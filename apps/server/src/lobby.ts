import { randomInt, randomUUID } from 'node:crypto';
import type { RoomSettings, RoomStatus, RoomView } from '@ccn/protocol';
import { CHARACTERS, ENGINE_VERSION, RULE_PRESETS, THEMES, contentHash, findOutfit, normalizeHex, cleanTeamName, PING_KINDS, TEAMS, TEAM_ORDER, teamLayoutProblem, outfitColorId, ruleConfig, type BotLevel, type RulePreset, type Seat, arenaId } from '@ccn/engine';
import { config } from './config.js';
import { MatchRuntime, type Emitter, type MatchResult, type MatchSeat, type RestoreData } from './match.js';
import type { LiveMatchRow, Store } from './store.js';

export interface Player { userId: string; pid: string; name: string }
export type { RoomSettings, RoomStatus };

export interface Slot {
  seat: Seat;
  kind: 'human' | 'bot';
  userId?: string;
  pid?: string;
  name: string;
  level: BotLevel;
  character?: string;
  outfit?: string;
  /** màu quân cá nhân #rrggbb */
  color?: string;
  ready: boolean;
  online: boolean;
  offlineSince?: number;
}

export interface Room {
  id: string;
  inviteCode: string;
  name: string;
  hostUserId: string;
  settings: RoomSettings;
  slots: (Slot | null)[]; // theo chỉ số ghế 0..3
  status: RoomStatus;
  readyDeadline?: number;
  readyTimer?: NodeJS.Timeout;
  closedTimer?: NodeJS.Timeout;
  match?: MatchRuntime;
  rematch: Set<string>;
  createdAt: number;
  /** đội trưởng mỗi đội (userId), máy chọn ngẫu nhiên và có thể nhường; chỉ có ở 2v2 */
  captains?: [string | null, string | null];
  /** số người thật mỗi đội ở lần chọn đội trưởng trước (để biết khi đội vừa đủ hai người) */
  capHumans?: [number, number];
}

/** Dữ liệu lưu cho một trận đang chơi (T505). Đổi hình dạng thì tăng `v`. */
interface LiveData {
  v: 1;
  engineVersion: number;
  contentHash: string;
  room: { id: string; inviteCode: string; name: string; hostUserId: string; settings: RoomSettings; createdAt: number };
  slots: (Slot | null)[];
  seats: Omit<MatchSeat, 'lastResult'>[];
  restore: RestoreData;
}

export const PING_COOLDOWN_MS = 2500;
export const PING_TTL_MS = 4000;

/** Người chơi có bao lâu để nối lại sau khi server khởi động lại, trước khi máy đi thay (ms) */
const RESTORE_GRACE_MS = 10_000;

export class LobbyError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

/** Thứ tự cấp ghế: 2 người ngồi đối diện */
const SEAT_ORDER: Seat[] = [0, 2, 1, 3];
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export interface LobbyHooks {
  toRoom: Emitter['toRoom'];
  toUser(userId: string, event: string, payload: unknown): void;
  joinSocketRoom(userId: string, roomId: string): void;
  leaveSocketRoom(userId: string, roomId: string): void;
}

export class Lobby {
  rooms = new Map<string, Room>();
  private byCode = new Map<string, string>();
  private userRoom = new Map<string, string>();
  private sweeper: NodeJS.Timeout;

  constructor(private hooks: LobbyHooks, private store: Store) {
    this.sweeper = setInterval(() => this.sweep(), 15_000);
    this.sweeper.unref();
  }

  // ---------- truy vấn ----------
  roomOf(userId: string): Room | undefined {
    const id = this.userRoom.get(userId);
    return id ? this.rooms.get(id) : undefined;
  }
  getRoom(roomId: string): Room {
    const r = this.rooms.get(roomId);
    if (!r) throw new LobbyError('ROOM_NOT_FOUND', 'Không tìm thấy phòng');
    return r;
  }

  view(room: Room): RoomView {
    return {
      roomId: room.id,
      inviteCode: room.inviteCode,
      name: room.name,
      hostPid: room.slots.find((s) => s?.userId === room.hostUserId)?.pid ?? null,
      status: room.status,
      settings: room.settings,
      readyDeadline: room.readyDeadline ?? null,
      matchId: room.match?.id ?? null,
      seats: room.slots.map((s, seat) =>
        s
          ? { seat, kind: s.kind, pid: s.pid, name: s.name, level: s.kind === 'bot' ? s.level : undefined, character: room.settings.characters ? s.character : undefined, outfit: s.outfit, color: s.color, captain: room.settings.teams && room.captains?.[seat % 2] === s.userId ? true : undefined, ready: s.ready, online: s.online }
          : { seat, empty: this.allowedSeats(room).includes(seat as Seat) ? 'open' : 'closed' },
      ),
    };
  }
  private allowedSeats(room: Room): Seat[] { return SEAT_ORDER.slice(0, room.settings.maxPlayers); }
  private push(room: Room) {
    this.fixCaptains(room);
    this.hooks.toRoom(room.id, 'room:state', this.view(room));
  }

  /**
   * Mỗi đội 2v2 có đúng một đội trưởng là người thật trong đội. Đội trưởng cũ còn trong đội thì giữ; mất (rời, đổi đội, bị mời ra)
   * thì máy chọn ngẫu nhiên một người thật còn lại; không còn người thật thì để trống.
   */
  private fixCaptains(room: Room) {
    if (!room.settings.teams) { room.captains = undefined; room.capHumans = undefined; return; }
    const caps: [string | null, string | null] = room.captains ?? [null, null];
    const before = room.capHumans ?? [0, 0];
    const now: [number, number] = [0, 0];
    for (const t of [0, 1] as const) {
      const humans = room.slots.filter((s): s is Slot => !!s && s.kind === 'human' && !!s.userId && s.seat % 2 === t);
      now[t] = humans.length;
      const keep = !!caps[t] && humans.some((h) => h.userId === caps[t]);
      // đội vừa đủ hai người thật mà chưa ai đặt tên/biểu tượng: máy chọn lại ngẫu nhiên giữa hai người cho công bằng
      const formed = humans.length === 2 && before[t] < 2 && !room.settings.teamNames?.[t] && !room.settings.teamEmblems?.[t];
      if (keep && !formed) continue;
      caps[t] = humans.length ? humans[randomInt(humans.length)].userId! : null;
    }
    room.captains = caps;
    room.capHumans = now;
  }

  /** Nhường chức đội trưởng cho một người thật cùng đội. Chỉ đội trưởng hiện tại. */
  setCaptain(userId: string, team: 0 | 1, pid: string) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Đội trưởng đã khóa khi trận bắt đầu');
    if (!room.settings.teams) throw new LobbyError('ILLEGAL_ACTION', 'Chỉ có đội trưởng ở chế độ 2v2');
    if (room.captains?.[team] !== userId) throw new LobbyError('NOT_CAPTAIN', 'Chỉ đội trưởng mới nhường được chức này');
    const target = room.slots.find((s) => s?.pid === pid && s.kind === 'human' && s.seat % 2 === team);
    if (!target?.userId || target.userId === userId) throw new LobbyError('ILLEGAL_ACTION', 'Chỉ nhường được cho người thật cùng đội');
    room.captains![team] = target.userId;
    this.push(room);
  }


  list(mode?: string, page = 0) {
    const open = [...this.rooms.values()].filter(
      (r) => !r.settings.isPrivate && r.status === 'LOBBY' && this.allowedSeats(r).some((s) => !r.slots[s]),
    );
    open.sort((a, b) => b.createdAt - a.createdAt);
    const per = 20;
    return {
      total: open.length,
      rooms: open.slice(page * per, page * per + per).map((r) => ({
        roomId: r.id, inviteCode: r.inviteCode, name: r.name,
        players: r.slots.filter(Boolean).length, maxPlayers: r.settings.maxPlayers,
        rulePreset: r.settings.rulePreset, mapId: r.settings.mapId,
      })),
    };
  }

  // ---------- phòng ----------
  create(p: Player, opts: Partial<RoomSettings> & { name?: string }): Room {
    if (this.roomOf(p.userId)) throw new LobbyError('ALREADY_IN_ROOM', 'Bạn đang ở trong một phòng');
    let code = '';
    do { code = Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join(''); } while (this.byCode.has(code));
    const room: Room = {
      id: randomUUID(),
      inviteCode: code,
      name: (opts.name ?? `Phòng của ${p.name}`).slice(0, 30),
      hostUserId: p.userId,
      settings: {
        rulePreset: opts.rulePreset ?? 'chuan-viet',
        dice: opts.dice ?? 1,
        mapId: ruleConfig(opts.rulePreset ?? 'chuan-viet', opts.dice).mapId,
        arena: arenaId(opts.arena),
        isPrivate: opts.isPrivate ?? false,
        maxPlayers: Math.min(4, Math.max(2, opts.maxPlayers ?? 4)),
        stopOnFirstWinner: opts.stopOnFirstWinner ?? false,
        teams: opts.teams ?? false,
        characters: opts.characters ?? false,
        items: opts.items ?? false,
      },
      slots: [null, null, null, null],
      status: 'LOBBY',
      rematch: new Set(),
      createdAt: Date.now(),
    };
    this.rooms.set(room.id, room);
    this.byCode.set(code, room.id);
    this.seatHuman(room, p);
    this.push(room);
    return room;
  }

  private seatHuman(room: Room, p: Player): Slot {
    const seat = this.allowedSeats(room).find((s) => !room.slots[s]);
    if (seat === undefined) throw new LobbyError('ROOM_FULL', 'Phòng đã đủ người');
    const slot: Slot = { seat, kind: 'human', userId: p.userId, pid: p.pid, name: p.name, level: 'easy', ready: false, online: true };
    room.slots[seat] = slot;
    this.userRoom.set(p.userId, room.id);
    this.hooks.joinSocketRoom(p.userId, room.id);
    return slot;
  }

  join(p: Player, target: { inviteCode?: string; roomId?: string }): Room {
    const existing = this.roomOf(p.userId);
    if (existing) {
      if (existing.id === target.roomId || existing.inviteCode === target.inviteCode?.toUpperCase()) return existing;
      throw new LobbyError('ALREADY_IN_ROOM', 'Bạn đang ở trong một phòng khác');
    }
    const id = target.roomId ?? this.byCode.get((target.inviteCode ?? '').trim().toUpperCase());
    const room = id ? this.rooms.get(id) : undefined;
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Không tìm thấy phòng');
    if (room.status === 'PLAYING') throw new LobbyError('MATCH_STARTED', 'Trận đã bắt đầu');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Phòng đang chuẩn bị, thử lại sau');
    this.seatHuman(room, p);
    this.push(room);
    return room;
  }

  leave(userId: string) {
    const room = this.roomOf(userId);
    if (!room) return;
    const seat = room.slots.findIndex((s) => s?.userId === userId) as Seat;
    if (room.status === 'PLAYING' && room.match && !room.match.ended) room.match.forfeit(userId);
    // sau forfeit, trận có thể đã kết thúc và đặt room về CLOSED
    room.slots[seat] = null;
    this.userRoom.delete(userId);
    this.hooks.leaveSocketRoom(userId, room.id);
    room.rematch.delete(userId);
    this.afterRemoval(room, userId);
  }

  private afterRemoval(room: Room, leftUserId: string) {
    const humans = room.slots.filter((s) => s?.kind === 'human');
    if (humans.length === 0) return this.destroy(room);
    if (room.hostUserId === leftUserId) room.hostUserId = humans[0]!.userId!;
    if (room.status === 'READY_CHECK') this.cancelReady(room);
    this.push(room);
  }

  /** `keepLive`: tắt server có chủ đích, giữ trận đang chơi trong nơi lưu để khôi phục lần khởi động sau */
  destroy(room: Room, keepLive = false) {
    if (room.readyTimer) clearTimeout(room.readyTimer);
    if (room.closedTimer) clearTimeout(room.closedTimer);
    if (room.match && !keepLive && !room.match.ended) this.store.dropLive(room.match.id);
    room.match?.destroy();
    for (const s of room.slots) if (s?.userId) { this.userRoom.delete(s.userId); this.hooks.leaveSocketRoom(s.userId, room.id); }
    this.rooms.delete(room.id);
    this.byCode.delete(room.inviteCode);
  }

  private requireHost(room: Room, userId: string) {
    if (room.hostUserId !== userId) throw new LobbyError('NOT_HOST', 'Chỉ chủ phòng làm được việc này');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Chỉ làm được khi phòng ở sảnh chờ');
  }

  settings(userId: string, patch: Partial<RoomSettings>) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    this.requireHost(room, userId);
    if (patch.maxPlayers !== undefined) {
      const mp = Math.min(4, Math.max(2, patch.maxPlayers));
      const allowed = SEAT_ORDER.slice(0, mp);
      if (room.slots.some((s, i) => s && !allowed.includes(i as Seat))) throw new LobbyError('SEATS_TAKEN', 'Có người đang ngồi ghế sẽ bị đóng');
      room.settings.maxPlayers = mp;
    }
    if (patch.rulePreset && RULE_PRESETS[patch.rulePreset]) room.settings.rulePreset = patch.rulePreset;
    if (patch.dice !== undefined) room.settings.dice = patch.dice;
    if (patch.arena !== undefined) room.settings.arena = arenaId(patch.arena);
    room.settings.mapId = ruleConfig(room.settings.rulePreset, room.settings.dice).mapId;
    if (patch.isPrivate !== undefined) room.settings.isPrivate = patch.isPrivate;
    if (patch.stopOnFirstWinner !== undefined) room.settings.stopOnFirstWinner = patch.stopOnFirstWinner;
    if (patch.characters !== undefined) room.settings.characters = patch.characters;
    if (patch.items !== undefined) room.settings.items = patch.items;
    if (patch.teams !== undefined) room.settings.teams = patch.teams;
    if (!room.settings.teams) { room.settings.teamNames = undefined; room.settings.teamEmblems = undefined; }
    if (room.settings.teams) room.settings.maxPlayers = 4; // 2v2 luôn đủ 4 ghế
    for (const s of room.slots) if (s) s.ready = false;
    this.push(room);
  }

  setCharacter(userId: string, characterId: string) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Chỉ làm được khi phòng ở sảnh chờ');
    const slot = room.slots.find((s) => s?.userId === userId);
    if (!slot || !Object.hasOwn(CHARACTERS, characterId)) throw new LobbyError('ILLEGAL_ACTION', 'Không có nhân vật này');
    slot.character = characterId;
    this.push(room);
  }

  /** Mã không có trong danh sách của theme → dùng mặc định. `seat`: chủ phòng chọn áo cho ghế máy. */
  setOutfit(userId: string, outfitId: string, seat?: Seat) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Chỉ làm được khi phòng ở sảnh chờ');
    if (seat !== undefined) this.requireHost(room, userId);
    const slot = seat === undefined ? room.slots.find((s) => s?.userId === userId) : room.slots[seat];
    if (seat !== undefined && slot?.kind !== 'bot') throw new LobbyError('ILLEGAL_ACTION', 'Chỉ chọn được áo cho ghế máy');
    if (!slot) return;
    const outfit = findOutfit(THEMES['san-dinh'], outfitId)?.id; // kể cả kiểu không áo khoác
    // áo quyết định màu người chơi nên không cho trùng
    if (outfit && room.slots.some((s) => s && s !== slot && outfitColorId(s.outfit) === outfitColorId(outfit))) throw new LobbyError('ILLEGAL_ACTION', 'Màu áo này đã có người chọn');
    slot.outfit = outfit;
    this.push(room);
  }

  /**
   * Màu quân cá nhân. Chỉ đổi được ở sảnh khi người chơi chưa Sẵn sàng; trận bắt đầu thì khóa.
   * Không cấm trùng màu (kể cả trùng màu phe): máy khách cảnh báo, quân luôn có ký hiệu cá nhân.
   */
  setColor(userId: string, color: string | null, seat?: Seat) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Màu quân đã khóa khi trận bắt đầu hoặc đang kiểm tra sẵn sàng');
    if (seat !== undefined) this.requireHost(room, userId);
    const slot = seat === undefined ? room.slots.find((s) => s?.userId === userId) : room.slots[seat];
    if (seat !== undefined && slot?.kind !== 'bot') throw new LobbyError('ILLEGAL_ACTION', 'Chỉ chọn được màu cho ghế máy');
    if (!slot) return;
    if (slot.kind === 'human' && slot.ready) throw new LobbyError('ILLEGAL_ACTION', 'Hủy Sẵn sàng trước khi đổi màu');
    const hex = color === null ? undefined : normalizeHex(color) ?? undefined;
    if (color !== null && !hex) throw new LobbyError('ILLEGAL_ACTION', 'Mã màu không hợp lệ (cần dạng #rrggbb)');
    slot.color = hex;
    this.push(room);
  }

  /** Đặt tên đội (2v2). Chỉ đội trưởng của đội đó được đổi; khóa khi trận bắt đầu. null/rỗng = tên mặc định. */
  setTeamName(userId: string, team: 0 | 1, name: string | null) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Tên đội đã khóa khi trận bắt đầu');
    if (!room.settings.teams) throw new LobbyError('ILLEGAL_ACTION', 'Chỉ đặt tên đội ở chế độ 2v2');
    if (room.captains?.[team] !== userId) throw new LobbyError('NOT_CAPTAIN', 'Chỉ đội trưởng mới đổi được tên đội');
    const clean = name === null ? null : cleanTeamName(name);
    if (name !== null && name.trim() && !clean) throw new LobbyError('ILLEGAL_ACTION', 'Tên đội không hợp lệ');
    const names: [string | null, string | null] = [...(room.settings.teamNames ?? [null, null])] as [string | null, string | null];
    const other = names[1 - team];
    if (clean && other && other.toLowerCase() === clean.toLowerCase()) throw new LobbyError('ILLEGAL_ACTION', 'Hai đội không được trùng tên');
    names[team] = clean;
    room.settings.teamNames = names[0] || names[1] ? names : undefined;
    this.push(room);
  }

  /** Chọn biểu tượng Tứ Linh làm đại diện đội. Chỉ đội trưởng; hai đội không được chọn trùng; khóa khi trận bắt đầu. */
  setTeamEmblem(userId: string, team: 0 | 1, emblem: string | null) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    if (room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Biểu tượng đội đã khóa khi trận bắt đầu');
    if (!room.settings.teams) throw new LobbyError('ILLEGAL_ACTION', 'Chỉ chọn biểu tượng đội ở chế độ 2v2');
    if (room.captains?.[team] !== userId) throw new LobbyError('NOT_CAPTAIN', 'Chỉ đội trưởng mới chọn được biểu tượng đội');
    if (emblem !== null && !Object.hasOwn(TEAMS, emblem)) throw new LobbyError('ILLEGAL_ACTION', 'Biểu tượng không hợp lệ');
    const cur: [string | null, string | null] = [...(room.settings.teamEmblems ?? [null, null])] as [string | null, string | null];
    // đội kia đang dùng danh tính nào (đã chọn hoặc mặc định) thì không chọn trùng
    if (emblem && (cur[1 - team] ?? TEAM_ORDER[1 - team]) === emblem) throw new LobbyError('ILLEGAL_ACTION', 'Đội kia đang dùng danh tính này');
    cur[team] = emblem;
    room.settings.teamEmblems = cur[0] || cur[1] ? cur : undefined;
    this.push(room);
  }

  /**
   * Tin nhắn chiến thuật/ping cho đồng đội (2v2). Không ảnh hưởng luật chơi. Chỉ gửi cho đồng đội người thật (và dội lại cho người gửi),
   * không bao giờ cho đối thủ hay khán giả. Giới hạn tần suất, ping tự hết hạn ở máy khách.
   */
  ping(userId: string, kind: string, piece?: number, now = Date.now()) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    if (!room.settings.teams || room.status !== 'PLAYING') throw new LobbyError('ILLEGAL_ACTION', 'Chỉ dùng ping trong trận 2v2');
    if (!(PING_KINDS as readonly string[]).includes(kind)) throw new LobbyError('ILLEGAL_ACTION', 'Ping không hợp lệ');
    const me = room.slots.find((s) => s?.userId === userId);
    if (!me) throw new LobbyError('ILLEGAL_ACTION', 'Khán giả không dùng được ping');
    if (now - (this.lastPing.get(userId) ?? -Infinity) < (config.fast ? 1 : PING_COOLDOWN_MS)) throw new LobbyError('RATE_LIMITED', 'Chờ một chút rồi ping tiếp');
    this.lastPing.set(userId, now);
    const mate = room.slots[(me.seat + 2) % 4];
    const payload = { seat: me.seat, kind, piece, at: now, ttlMs: PING_TTL_MS };
    this.hooks.toUser(userId, 'ping:show', payload);
    if (mate?.kind === 'human' && mate.userId) this.hooks.toUser(mate.userId, 'ping:show', payload);
    return mate?.kind === 'human';
  }
  private lastPing = new Map<string, number>();

  addBot(userId: string, level: BotLevel = 'easy', seatWanted?: Seat) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    this.requireHost(room, userId);
    const allowed = this.allowedSeats(room);
    const seat = seatWanted !== undefined && allowed.includes(seatWanted) && !room.slots[seatWanted] ? seatWanted : allowed.find((s) => !room.slots[s]);
    if (seat === undefined) throw new LobbyError('ROOM_FULL', 'Hết ghế trống');
    room.slots[seat] = { seat, kind: 'bot', name: this.botName(level, seat), level, ready: true, online: true };
    this.push(room);
  }

  kick(userId: string, seat: Seat) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    this.requireHost(room, userId);
    const s = room.slots[seat];
    if (!s) return;
    if (s.userId === userId) throw new LobbyError('ILLEGAL_ACTION', 'Không thể tự đuổi mình');
    room.slots[seat] = null;
    if (s.userId) {
      this.userRoom.delete(s.userId);
      this.hooks.toUser(s.userId, 'room:kicked', { roomId: room.id });
      this.hooks.leaveSocketRoom(s.userId, room.id);
    }
    this.push(room);
  }

  ready(userId: string, ready: boolean) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    const slot = room.slots.find((s) => s?.userId === userId);
    if (!slot) return;
    slot.ready = ready;
    this.push(room);
    if (room.status === 'READY_CHECK' && room.slots.every((s) => !s || s.ready)) this.startMatch(room);
  }

  // ---------- bắt đầu trận ----------
  /** Đổi sang ghế trống (để chọn đội). */
  moveSeat(userId: string, seat: Seat) {
    const room = this.roomOf(userId);
    if (!room || room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Chỉ đổi ghế khi phòng ở sảnh chờ');
    const from = room.slots.findIndex((s) => s?.userId === userId) as Seat;
    if (from === seat) return;
    if (room.slots[seat] || !this.allowedSeats(room).includes(seat)) throw new LobbyError('SEATS_TAKEN', 'Ghế không còn trống');
    const slot = room.slots[from]!;
    room.slots[from] = null;
    room.slots[seat] = { ...slot, seat, ready: false };
    this.push(room);
  }

  private botName = (level: BotLevel, seat: number) => `Máy ${level === 'easy' ? 'Dễ' : 'Vừa'} ${seat + 1}`;

  /**
   * Đổi chỗ hai ghế (kể cả ghế trống): chủ phòng đổi bất kỳ ai; người chơi thường chỉ đổi ghế của mình với ghế máy hoặc ghế trống.
   * Đội do ghế quyết định (ghế chẵn/lẻ) nên máy khách không tự khai đội. Ai bị đổi đều phải bấm Sẵn sàng lại.
   */
  swapSeats(userId: string, a: Seat, b: Seat) {
    const room = this.roomOf(userId);
    if (!room || room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Chỉ đổi chỗ khi phòng ở sảnh chờ');
    const allowed = this.allowedSeats(room);
    if (a === b || !allowed.includes(a) || !allowed.includes(b)) throw new LobbyError('ILLEGAL_ACTION', 'Ghế không hợp lệ');
    const mine = (s: Slot | null) => s?.userId === userId;
    const [x, y] = [room.slots[a], room.slots[b]];
    if (!(room.hostUserId === userId || (mine(x) && (!y || y.kind === 'bot')) || (mine(y) && (!x || x.kind === 'bot')))) throw new LobbyError('NOT_HOST', 'Chỉ chủ phòng đổi chỗ người khác được');
    const move = (s: Slot | null, seat: Seat): Slot | null => (s ? { ...s, seat, ready: s.kind === 'bot', ...(s.kind === 'bot' ? { name: this.botName(s.level, seat) } : {}) } : null);
    room.slots[a] = move(y, a);
    room.slots[b] = move(x, b);
    this.push(room);
  }

  /** Ghép đội tự động: chủ phòng xáo trộn người và máy giữa các ghế. */
  shuffleSeats(userId: string) {
    const room = this.roomOf(userId);
    if (!room || room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Chỉ xáo đội khi phòng ở sảnh chờ');
    this.requireHost(room, userId);
    const seats = this.allowedSeats(room);
    const people = seats.map((s) => room.slots[s]).filter((s): s is Slot => !!s);
    for (let i = people.length - 1; i > 0; i--) { const j = randomInt(i + 1); [people[i], people[j]] = [people[j], people[i]]; }
    const order = [...seats].sort((p, q) => p - q);
    for (const s of seats) room.slots[s] = null;
    // lấp đầy theo thứ tự ghế để vẫn đủ đội khi chưa đầy phòng
    people.forEach((p, i) => { const seat = order[i]; room.slots[seat] = { ...p, seat, ready: p.kind === 'bot', ...(p.kind === 'bot' ? { name: this.botName(p.level, seat) } : {}) }; });
    room.captains = undefined; room.capHumans = undefined; // xáo đội thì máy chọn lại đội trưởng ngẫu nhiên
    this.push(room);
  }

  /** Lấp mọi ghế trống bằng máy (AI lấp vị trí trống theo cấu hình phòng). */
  fillBots(userId: string, level: BotLevel = 'easy') {
    const room = this.roomOf(userId);
    if (!room || room.status !== 'LOBBY') throw new LobbyError('ROOM_BUSY', 'Chỉ làm được khi phòng ở sảnh chờ');
    this.requireHost(room, userId);
    for (const seat of this.allowedSeats(room)) if (!room.slots[seat]) room.slots[seat] = { seat, kind: 'bot', name: this.botName(level, seat), level, ready: true, online: true };
    this.push(room);
  }

  requestStart(userId: string) {
    const room = this.roomOf(userId);
    if (!room) throw new LobbyError('ROOM_NOT_FOUND', 'Bạn chưa ở trong phòng');
    this.requireHost(room, userId);
    const filled = room.slots.filter(Boolean);
    if (filled.length < 2) throw new LobbyError('NOT_ENOUGH_PLAYERS', 'Cần ít nhất 2 người chơi (thêm máy nếu muốn)');
    if (room.settings.teams) {
      const problem = teamLayoutProblem(filled.map((s) => s!.seat));
      if (problem) throw new LobbyError('NOT_ENOUGH_PLAYERS', problem);
    }
    if (room.settings.teams) {
      // 2v2: mọi thành viên thật phải bấm Sẵn sàng trước; chủ phòng chỉ bắt đầu khi đủ (không còn kiểm tra sẵn sàng đá người)
      const waiting = filled.filter((s) => s!.kind === 'human' && s!.userId !== userId && !s!.ready).map((s) => s!.name);
      if (waiting.length) throw new LobbyError('NOT_READY', `Chờ ${waiting.join(', ')} bấm Sẵn sàng`);
    }
    for (const s of filled) if (s!.kind === 'bot' || s!.userId === userId) s!.ready = true;
    const humans = filled.filter((s) => s!.kind === 'human');
    if (humans.every((s) => s!.ready)) return this.startMatch(room);
    room.status = 'READY_CHECK';
    room.readyDeadline = Date.now() + config.readyCheckSec * 1000;
    room.readyTimer = setTimeout(() => this.readyTimeout(room), config.readyCheckSec * 1000);
    this.push(room);
  }

  private readyTimeout(room: Room) {
    if (room.status !== 'READY_CHECK') return;
    for (let i = 0; i < 4; i++) {
      const s = room.slots[i];
      if (s && s.kind === 'human' && !s.ready) {
        room.slots[i] = null;
        this.userRoom.delete(s.userId!);
        this.hooks.toUser(s.userId!, 'room:kicked', { roomId: room.id, reason: 'Không bấm Sẵn sàng' });
        this.hooks.leaveSocketRoom(s.userId!, room.id);
      }
    }
    this.cancelReady(room);
    this.push(room);
  }

  private cancelReady(room: Room) {
    if (room.readyTimer) clearTimeout(room.readyTimer);
    room.readyTimer = undefined;
    room.readyDeadline = undefined;
    room.status = 'LOBBY';
    for (const s of room.slots) if (s && s.kind === 'human') s.ready = false;
  }

  private startMatch(room: Room) {
    if (room.readyTimer) clearTimeout(room.readyTimer);
    room.readyTimer = undefined; room.readyDeadline = undefined;
    const ids = Object.keys(CHARACTERS);
    // ai chưa chọn (kể cả máy) được chọn ngẫu nhiên
    const characterOf = (s: Slot) => (room.settings.characters ? s.character ?? ids[randomInt(ids.length)] : undefined);
    const seats: MatchSeat[] = room.slots.filter((s): s is Slot => !!s).map((s) => ({
      character: characterOf(s),
      outfit: s.outfit, color: s.color,
      seat: s.seat, userId: s.userId, pid: s.pid, name: s.name, kind: s.kind, level: s.level,
      status: s.kind === 'bot' ? 'bot' : s.online ? 'online' : 'offline', graceUntil: s.online ? undefined : Date.now() + config.graceSec * 1000,
      timeouts: 0, lastSeq: 0,
    }));
    room.status = 'PLAYING';
    room.rematch.clear();
    const match = this.buildMatch(room, randomUUID(), seats);
    this.push(room);
    match.start();
  }

  private buildMatch(room: Room, id: string, seats: MatchSeat[], restore?: RestoreData): MatchRuntime {
    const match = new MatchRuntime(
      id, room.id, seats, room.settings.rulePreset, room.settings.stopOnFirstWinner,
      { toRoom: this.hooks.toRoom, toUser: (userId, event, payload) => this.hooks.toUser(userId, event, payload) },
      (r) => this.onMatchEnd(room, r), room.settings.mapId, room.settings.items, room.settings.dice,
      () => this.store.markLive(id), restore, room.settings.teams, room.settings.arena, room.settings.teamNames, room.settings.teamEmblems,
    );
    room.match = match;
    this.store.trackLive(id, room.id, () => this.liveData(room));
    return match;
  }

  private liveData(room: Room): LiveData {
    const m = room.match!;
    return {
      v: 1,
      engineVersion: ENGINE_VERSION,
      contentHash: contentHash(m.state.mapId, Object.values(m.state.characters), m.state.itemsOn),
      room: { id: room.id, inviteCode: room.inviteCode, name: room.name, hostUserId: room.hostUserId, settings: room.settings, createdAt: room.createdAt },
      slots: room.slots,
      seats: m.seats.map(({ lastResult: _r, ...s }) => s),
      restore: { seed: m.seed, botSeed: m.botSeed, actions: m.actions, limitLeftMs: m.limitLeftMs() },
    };
  }

  /** Dựng lại các trận dở dang đã lưu. Gọi một lần lúc khởi động, trước khi nhận kết nối. */
  restoreLive(): { restored: number; dropped: number } {
    let restored = 0, dropped = 0;
    for (const row of this.store.liveRows()) {
      try {
        if (this.restoreOne(row)) restored++; else { this.store.dropLive(row.matchId); dropped++; }
      } catch (e) {
        console.error(`[lobby] không khôi phục được trận ${row.matchId}:`, (e as Error).message);
        this.store.dropLive(row.matchId); dropped++;
      }
    }
    return { restored, dropped };
  }

  private restoreOne(row: LiveMatchRow): boolean {
    const d = row.data as LiveData;
    if (d?.v !== 1 || d.engineVersion !== ENGINE_VERSION) return false; // luật đã đổi: phát lại sẽ lệch
    const now = Date.now();
    const slots = d.slots.map((s) => (s ? { ...s, ready: false, online: s.kind === 'bot', offlineSince: s.kind === 'bot' ? undefined : now } : null));
    const humans = slots.filter((s) => s?.kind === 'human');
    if (humans.length === 0 || humans.some((s) => !this.store.getUser(s!.userId!))) return false;
    const room: Room = { ...d.room, slots, status: 'PLAYING', rematch: new Set(), createdAt: d.room.createdAt };
    const seats: MatchSeat[] = d.seats.map((s) => ({
      ...s, timeouts: 0, lastSeq: 0,
      status: s.kind === 'bot' ? 'bot' : 'offline',
      graceUntil: s.kind === 'bot' ? undefined : now + config.graceSec * 1000,
    }));
    const match = this.buildMatch(room, row.matchId, seats, d.restore);
    if (contentHash(match.state.mapId, Object.values(match.state.characters), match.state.itemsOn) !== d.contentHash || match.ended) {
      match.destroy();
      return false;
    }
    this.rooms.set(room.id, room);
    this.byCode.set(room.inviteCode, room.id);
    for (const s of humans) this.userRoom.set(s!.userId!, room.id);
    match.restart(RESTORE_GRACE_MS);
    return true;
  }

  private onMatchEnd(room: Room, r: MatchResult) {
    this.store.dropLive(r.matchId);
    room.status = 'CLOSED';
    for (const s of room.slots) if (s) s.ready = false;
    const players = r.seats.map((s) => ({ seat: s.seat, userId: s.userId, name: s.name, bot: s.kind === 'bot' }));
    this.store.addHistory({
      matchId: r.matchId, endedAt: Date.now(), rulePreset: r.preset, mapId: r.state.mapId, seed: r.seed,
      engineVersion: ENGINE_VERSION, contentHash: contentHash(r.state.mapId, Object.values(r.state.characters), r.state.itemsOn), characters: r.state.characters, items: r.state.itemsOn, config: r.config, seats: r.seats.map((s) => s.seat),
      players, ranking: r.ranking, turns: r.state.turnCount, reason: r.reason, actions: r.actions,
    });
    for (const s of r.seats) {
      const u = s.userId ? this.store.getUser(s.userId) : undefined;
      if (!u) continue;
      u.stats.games += 1;
      // 2v2: cả hai người đội thắng đều được tính thắng
      if (r.state.config.teams ? s.seat % 2 === r.state.winnerTeam : r.ranking[0] === s.seat) u.stats.wins += 1;
      u.stats.captures += r.state.stats[s.seat]?.captures ?? 0;
      this.store.touchUser(u);
    }
    this.hooks.toRoom(room.id, 'match:ended', {
      matchId: r.matchId, ranking: r.ranking, seed: r.seed, replayId: r.matchId, reason: r.reason,
      scores: r.ranking.map((seat, i) => ({ seat, rank: i + 1, ...r.state.stats[seat] })),
      closesAt: Date.now() + config.closedSec * 1000,
    });
    this.push(room);
    room.closedTimer = setTimeout(() => this.backToLobby(room), config.closedSec * 1000);
  }

  rematch(userId: string) {
    const room = this.roomOf(userId);
    if (!room || room.status !== 'CLOSED') return;
    room.rematch.add(userId);
    const humans = room.slots.filter((s) => s?.kind === 'human').length;
    if (room.rematch.size >= Math.min(2, humans)) this.backToLobby(room);
  }

  private backToLobby(room: Room) {
    if (!this.rooms.has(room.id) || room.status !== 'CLOSED') return;
    if (room.closedTimer) clearTimeout(room.closedTimer);
    room.status = 'LOBBY';
    room.match = undefined;
    room.rematch.clear();
    // người đã rời/offline lâu bị dọn
    for (let i = 0; i < 4; i++) {
      const s = room.slots[i];
      if (s?.kind === 'human' && !s.online) { room.slots[i] = null; this.userRoom.delete(s.userId!); }
    }
    const humans = room.slots.filter((s) => s?.kind === 'human');
    if (humans.length === 0) return this.destroy(room);
    if (!humans.some((s) => s!.userId === room.hostUserId)) room.hostUserId = humans[0]!.userId!;
    this.push(room);
  }

  // ---------- kết nối ----------
  /** Gọi khi một người vừa có socket đầu tiên. Trả về phòng nếu họ đang ở trong phòng (reconnect). */
  attach(userId: string): Room | undefined {
    const room = this.roomOf(userId);
    if (!room) return undefined;
    const slot = room.slots.find((s) => s?.userId === userId);
    if (slot) { slot.online = true; slot.offlineSince = undefined; }
    this.hooks.joinSocketRoom(userId, room.id);
    room.match?.setOnline(userId, true);
    this.push(room);
    return room;
  }
  detach(userId: string) {
    const room = this.roomOf(userId);
    if (!room) return;
    const slot = room.slots.find((s) => s?.userId === userId);
    if (slot) { slot.online = false; slot.offlineSince = Date.now(); }
    room.match?.setOnline(userId, false);
    this.push(room);
  }

  private sweep() {
    const now = Date.now();
    for (const room of [...this.rooms.values()]) {
      const humans = room.slots.filter((s) => s?.kind === 'human');
      if (humans.length === 0) { this.destroy(room); continue; }
      // dọn người offline quá lâu khi chưa vào trận
      if (room.status === 'LOBBY' || room.status === 'CLOSED') {
        for (let i = 0; i < 4; i++) {
          const s = room.slots[i];
          if (s?.kind === 'human' && !s.online && s.offlineSince && now - s.offlineSince > 2 * 60_000) {
            room.slots[i] = null; this.userRoom.delete(s.userId!);
            this.afterRemoval(room, s.userId!);
          }
        }
      }
      // phòng không còn ai online quá 5 phút
      if (humans.every((s) => !s!.online && s!.offlineSince && now - s!.offlineSince > 5 * 60_000)) this.destroy(room);
    }
  }

  shutdown() {
    clearInterval(this.sweeper);
    for (const r of this.rooms.values()) this.destroy(r, true);
  }
}
