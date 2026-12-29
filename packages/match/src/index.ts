// Điều phối một trận: lượt, bot, timeout, reconnect. Thuần TypeScript (không Node, không DOM):
// server dùng cho PvP online, trình duyệt dùng cho PvE/hot-seat offline.
import {
  ruleConfig, apply, isLeader, shopCount, shopWait, leaderScore, levelOf, chooseAction, chooseMove, createMatch, filterEvents, itemOptions, makeRng, redactFor, skillOption, skillWhy, validateAction, viewFor,
  IllegalActionError, type Action, type BotLevel, type GameEvent, type MatchState, type Rng, type Seat,
  type StampedEvent, type RulePreset, type RuleConfig, arenaId
} from '@ccn/engine';
import type { MatchMeta } from '@ccn/protocol';

export type ConnStatus = 'online' | 'offline' | 'bot';

export interface MatchSeat {
  seat: Seat;
  userId?: string;
  pid?: string;
  name: string;
  kind: 'human' | 'bot';
  level: BotLevel;
  character?: string;
  /** áo khoác: chỉ để vẽ, không vào engine */
  outfit?: string;
  /** màu quân cá nhân: chỉ để vẽ, không vào engine */
  color?: string;
  status: ConnStatus;
  graceUntil?: number;
  timeouts: number;
  lastSeq: number;
  lastResult?: unknown;
}

export interface MatchResult {
  matchId: string;
  ranking: Seat[];
  seed: string;
  config: RuleConfig;
  reason: string;
  state: MatchState;
  seats: MatchSeat[];
  actions: { seat: Seat | null; action: Action }[];
  preset: RulePreset;
}

export type ActionResult = { ok: true; version: number } | { ok: false; code: string; message: string };

export type Viewer = Seat | 'spectator';
/**
 * `perViewer` chỉ có khi trận có thông tin ẩn: host phải gửi cho mỗi người bản của riêng họ
 * và không được phát `payload` (bản của khán giả) thay cho nó.
 */
export type Emit = (event: string, payload: unknown, perViewer?: (viewer: Viewer) => unknown) => void;

export interface MatchOptions {
  id: string;
  seats: MatchSeat[];
  preset: RulePreset;
  stopOnFirstWinner: boolean;
  /** đồng đội 2v2 */
  teams?: boolean;
  /** tên đội tự đặt, chỉ để hiển thị */
  teamNames?: [string | null, string | null];
  teamEmblems?: [string | null, string | null];
  items?: boolean;
  /** số viên xúc xắc, mặc định 1 */
  dice?: 1 | 2;
  mapId?: string;
  /** bản đồ (cảnh chơi) */
  arena?: string;
  /** hex 64 ký tự, sinh bởi host bằng nguồn ngẫu nhiên an toàn */
  seed: string;
  /** cam kết SHA-256(seed) gửi đầu trận; rỗng khi host chính là người chơi (offline) */
  seedHash: string;
  botSeed: number;
  emit: Emit;
  onEnd: (r: MatchResult) => void;
  /** co giãn độ trễ hoạt ảnh/bot */
  delay?: (ms: number) => number;
  graceMs?: number;
  /** đồng hồ lượt: tắt khi chơi offline */
  turnTimer?: boolean;
  /** giới hạn thời gian trận theo luật */
  timeLimit?: boolean;
  /** thay bộ chọn hành động của bot (vd chạy trong Web Worker) */
  chooseBotAction?: (state: MatchState, level: BotLevel) => Promise<Action>;
  /** chế độ thử nghiệm (chỉ chơi offline): cho phép chỉnh trạng thái trận qua `sandboxEdit` để tự kiểm thử */
  sandbox?: boolean;
  /** gọi sau mỗi hành động đã áp dụng (host dùng để lưu trận đang chơi) */
  onProgress?: () => void;
  /** dựng lại trận đang dở: phát lại các hành động từ seed; sau đó gọi `restart()` thay cho `start()` */
  restore?: { actions: { seat: Seat | null; action: Action }[]; limitLeftMs?: number };
}

const ERROR_TEXT: Record<string, string> = {
  NOT_YOUR_TURN: 'Chưa đến lượt bạn',
  WRONG_PHASE: 'Sai pha của lượt',
  ILLEGAL_ACTION: 'Nước đi không hợp lệ',
  MATCH_FINISHED: 'Trận đã kết thúc',
  STALE_VERSION: 'Trạng thái đã cũ, đang đồng bộ lại',
};

type Timer = ReturnType<typeof setTimeout>;

/** Một trận đang chạy. Host giữ instance này là nguồn sự thật duy nhất. */
export class MatchController {
  readonly id: string;
  readonly seed: string;
  readonly seedHash: string;
  state: MatchState;
  seats: MatchSeat[];
  log: StampedEvent[] = [];
  actions: { seat: Seat | null; action: Action }[] = [];
  deadline: number | null = null;
  ended = false;
  private timer: Timer | null = null;
  private limitTimer: Timer | null = null;
  private limitLeft = 0;
  private limitSince = 0;
  private paused = false;
  private botRng: Rng;
  private preset: RulePreset;
  private delay: (ms: number) => number;
  private graceMs: number;
  private turnTimer: boolean;

  constructor(private opts: MatchOptions) {
    this.id = opts.id;
    this.seed = opts.seed;
    this.seedHash = opts.seedHash;
    this.seats = opts.seats;
    this.preset = opts.preset;
    this.delay = opts.delay ?? ((ms) => ms);
    this.graceMs = opts.graceMs ?? 60_000;
    this.turnTimer = opts.turnTimer ?? true;
    const cfg = { ...ruleConfig(opts.preset, opts.dice), stopOnFirstWinner: opts.stopOnFirstWinner, teams: !!opts.teams };
    this.state = createMatch({ seats: this.seats.map((s) => s.seat), config: cfg, seed: this.seed, mapId: opts.mapId,
      characters: Object.fromEntries(this.seats.map((s) => [s.seat, s.character])),
      items: opts.items,
    });
    this.botRng = makeRng(opts.botSeed);
    if (opts.restore) {
      for (const { seat, action } of opts.restore.actions) {
        const res = apply(this.state, action);
        this.state = res.state;
        this.actions.push({ seat, action });
        const fromSeq = this.state.eventSeq - res.events.length;
        this.log.push(...res.events.map((e, i) => ({ ...e, seq: fromSeq + i + 1 })));
      }
      if (this.state.status === 'finished') this.ended = true;
    }
    if (cfg.maxMatchSeconds && (opts.timeLimit ?? true)) {
      this.limitLeft = opts.restore?.limitLeftMs ?? cfg.maxMatchSeconds * 1000;
      if (!this.ended) this.startLimit();
    }
  }

  get botSeed() { return this.opts.botSeed; }

  /** thời gian còn lại của giới hạn trận (ms); null nếu luật không có giới hạn */
  limitLeftMs(): number | null {
    if (!this.state.config.maxMatchSeconds || !(this.opts.timeLimit ?? true)) return null;
    return this.limitTimer ? Math.max(0, this.limitLeft - (Date.now() - this.limitSince)) : this.limitLeft;
  }

  /** Tiếp tục một trận vừa dựng lại. `graceMs` cho người chơi thời gian nối lại trước khi máy đi thay. */
  restart(graceMs = 0) {
    if (this.ended) return;
    this.emitTurn();
    this.schedule(this.delay(graceMs));
  }

  private startLimit() {
    if (this.limitLeft <= 0) return;
    this.limitSince = Date.now();
    this.limitTimer = setTimeout(() => this.step({ type: 'timeup' }, null), this.limitLeft);
  }

  seatInfo(seat: Seat) { return this.seats.find((s) => s.seat === seat)!; }
  seatOfUser(userId: string) { return this.seats.find((s) => s.userId === userId); }

  meta(): MatchMeta {
    return {
      matchId: this.id,
      seedHash: this.seedHash,
      mapId: this.state.mapId,
      arena: arenaId(this.opts.arena),
      ruleConfig: this.state.config,
      teamNames: this.opts.teams ? this.opts.teamNames : undefined,
      teamEmblems: this.opts.teams ? this.opts.teamEmblems : undefined,
      items: this.state.itemsOn,
      seats: this.seats.map((s) => ({ seat: s.seat, pid: s.pid, name: s.name, kind: s.kind, status: s.status, level: s.kind === 'bot' ? s.level : undefined, character: s.character, outfit: s.outfit, color: s.color })),
    };
  }

  snapshot(viewer: Viewer = 'spectator') {
    return {
      matchId: this.id,
      version: this.state.version,
      eventSeq: this.state.eventSeq,
      view: viewFor(this.state, viewer),
      deadline: this.deadline,
      seats: this.seats.map((s) => ({ seat: s.seat, status: s.status, graceUntil: s.graceUntil })),
    };
  }

  turnInfo(viewer: Viewer = 'spectator') {
    const t = this.state.turn;
    const view = viewFor(this.state, viewer);
    const option = this.ended ? null : skillOption(this.state);
    return {
      matchId: this.id, seat: t.seat, phase: t.phase, dice: t.dice, natural: t.natural, moves: t.moves, legal: t.legal, round: this.state.round, deadline: this.deadline,
      msLeft: this.deadline === null ? null : Math.max(0, this.deadline - Date.now()),
      skill: option && { targets: option.targets, targets2: option.targets2 }, skillWhy: this.ended ? null : skillWhy(this.state), cooldowns: { ...this.state.cooldowns }, energy: { ...this.state.energy }, levels: Object.fromEntries(this.state.seats.map((s) => [s.seat, levelOf(this.state, s.seat)])),
      stats: Object.fromEntries(this.state.seats.map((s) => [s.seat, { ...this.state.stats[s.seat] }])),
      standings: Object.fromEntries(this.state.seats.map((s) => [s.seat, leaderScore(this.state, s.seat)])),
      leader: this.state.seats.find((s) => isLeader(this.state, s.seat))?.seat ?? null,
      shields: this.state.effects.filter((e) => e.kind === 'shield').map(({ pieceId, turns }) => ({ pieceId, turns })),
      statuses: this.state.effects.filter((e) => e.kind !== 'shield' && e.kind !== 'sleep').map(({ kind, pieceId, turns, amount }) => ({ pieceId, status: kind, turns, ...(amount !== undefined ? { amount } : {}) })),
      sleeping: this.state.effects.filter((e) => e.kind === 'sleep').map((e) => e.pieceId), reverse: t.reverse,
      boxes: this.state.itemTiles.filter((t) => t.status === 'AVAILABLE').map((t) => t.tile),
      itemTiles: this.state.itemTiles.map(({ tile, status, readyRound }) => ({ tile, status, ...(readyRound !== undefined ? { readyRound } : {}) })),
      draft: view.draft && { id: view.draft.id, seat: view.draft.seat, choices: view.draft.choices, seconds: view.draft.seconds, source: view.draft.source, deadline: this.draftDeadline },
      traps: view.traps.map(({ tile, owner }) => ({ tile, owner })),
      gates: Object.keys(this.state.gates ?? {}).map(Number) as Seat[],
      barriers: this.state.barriers.map(({ tile, owner, expires }) => ({ tile, owner, expires })),
      zones: this.state.zones.map(({ tiles, owner, turns }) => ({ tiles: [...tiles], owner, turns })),
      fate: t.fate ? t.fate.map((f) => [...f]) : null,
      items: viewer === 'spectator' ? [] : [...view.inventory[viewer]],
      buys: t.buys ?? 0,
      ...(viewer === 'spectator' ? {} : { shopCount: shopCount(this.state, viewer), shopWait: shopWait(this.state, viewer) }),
      itemCounts: Object.fromEntries(Object.entries(this.state.inventory).map(([seat, bag]) => [seat, bag.length])),
      itemOptions: this.ended || viewer !== t.seat ? [] : itemOptions(this.state).map(({ slot, targets, targets2 }) => ({ slot, targets, targets2 })),
    };
  }

  /** phát một thông điệp; nội dung phụ thuộc người xem khi trận có thông tin ẩn */
  private publish(event: string, build: (viewer: Viewer) => unknown) {
    this.opts.emit(event, build('spectator'), this.state.itemsOn ? build : undefined);
  }

  start() {
    this.publish('match:started', (v) => ({ ...this.meta(), view: viewFor(this.state, v) }));
    this.emitTurn();
    this.schedule(this.delay(1200));
  }

  /** Tạm dừng bot và đồng hồ (chỉ dùng khi chơi offline). */
  pause() {
    if (this.paused || this.ended) return;
    this.paused = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.limitTimer) {
      clearTimeout(this.limitTimer);
      this.limitTimer = null;
      this.limitLeft -= Date.now() - this.limitSince;
    }
  }

  resume() {
    if (!this.paused || this.ended) return;
    this.paused = false;
    this.startLimit();
    this.schedule(this.delay(400));
  }

  // ---------- kết nối ----------
  setOnline(userId: string, online: boolean) {
    const s = this.seatOfUser(userId);
    if (!s || this.ended) return;
    if (online) {
      s.status = 'online';
      s.graceUntil = undefined;
      s.timeouts = 0;
    } else if (s.status === 'online') {
      s.status = 'offline';
      s.graceUntil = Date.now() + this.graceMs;
    }
    this.opts.emit('player:connection', { seat: s.seat, status: s.status, graceUntil: s.graceUntil });
    if (s.seat === this.state.turn.seat) this.schedule(this.delay(600));
  }

  private isAuto(s: MatchSeat): boolean {
    if (s.kind === 'bot' || s.status === 'bot') return true;
    if (s.status === 'offline') {
      if (s.graceUntil && Date.now() > s.graceUntil) { s.status = 'bot'; this.opts.emit('player:connection', { seat: s.seat, status: 'bot' }); }
      return true;
    }
    return false;
  }

  // ---------- hành động ----------
  humanAction(userId: string, seq: number, expectedVersion: number | undefined, action: Action): ActionResult {
    const s = this.seatOfUser(userId);
    if (!s) return { ok: false, code: 'UNAUTHORIZED', message: 'Bạn không ở trong trận này' };
    if (this.ended) return { ok: false, code: 'MATCH_FINISHED', message: ERROR_TEXT.MATCH_FINISHED };
    if (seq <= s.lastSeq) return (s.lastResult as ActionResult) ?? { ok: true, version: this.state.version }; // trùng lặp: trả lại kết quả cũ
    if (expectedVersion !== undefined && expectedVersion !== this.state.version) {
      return { ok: false, code: 'STALE_VERSION', message: ERROR_TEXT.STALE_VERSION };
    }
    s.lastSeq = seq;
    const res = this.step(action, s.seat);
    s.lastResult = res;
    if (res.ok) { s.timeouts = 0; if (s.status === 'bot' && s.kind === 'human') s.status = 'online'; }
    return res;
  }

  /** Người chơi chủ động rời trận → bị loại */
  forfeit(userId: string) {
    const s = this.seatOfUser(userId);
    if (!s || this.ended) return;
    this.step({ type: 'forfeit', seat: s.seat }, null);
  }

  private step(action: Action, by: Seat | null): ActionResult {
    if (this.ended) return { ok: false, code: 'MATCH_FINISHED', message: ERROR_TEXT.MATCH_FINISHED };
    try {
      if (by !== null) validateAction(this.state, by, action);
      const res = apply(this.state, action);
      this.state = res.state;
      this.actions.push({ seat: by, action });
      const fromSeq = this.state.eventSeq - res.events.length;
      const stamped: StampedEvent[] = res.events.map((e, i) => ({ ...e, seq: fromSeq + i + 1 }));
      this.log.push(...stamped);
      const version = this.state.version;
      this.opts.onProgress?.();
      this.publish('game:events', (v) => ({ matchId: this.id, version, fromSeq, events: filterEvents(stamped, v) }));
      if (this.state.status === 'finished') { this.end(); return { ok: true, version: this.state.version }; }
      this.emitTurn();
      this.schedule(this.gapFor(res.events));
      return { ok: true, version: this.state.version };
    } catch (e) {
      if (e instanceof IllegalActionError) return { ok: false, code: e.code, message: ERROR_TEXT[e.code] ?? e.message };
      throw e;
    }
  }

  /** thời gian để client chạy xong hoạt ảnh trước khi đồng hồ lượt kế tiếp bắt đầu */
  private gapFor(events: GameEvent[]): number {
    let ms = 250;
    for (const e of events) {
      if (e.type === 'rolled') ms += 800;
      else if (e.type === 'skill_used') ms += 700;
      else if (e.type === 'die_changed') ms += 400;
      else if (e.type === 'swapped') ms += 800;
      else if (e.type === 'pushed' || e.type === 'trap_triggered') ms += 700;
      else if (e.type === 'item_used' || e.type === 'item_gained' || e.type === 'item_draft_created') ms += 500;
      else if (e.type === 'moved') ms += Math.min(1200, 120 * e.path.length) + 150;
      else if (e.type === 'captured') ms += 900;
      else if (e.type === 'no_moves') ms += 1000;
      else if (e.type === 'triple_extra') ms += 900;
      else if (e.type === 'finished') ms += 1500;
    }
    return this.delay(Math.min(ms, 3500));
  }

  private emitTurn() {
    const t = this.state.turn;
    this.deadline = null;
    this.draftDeadline = null;
    if (this.turnTimer && !this.isAuto(this.seatInfo(t.seat))) this.deadline = Date.now() + this.state.config.turnSeconds * 1000;
    this.publish('game:turn', (v) => this.turnInfo(v));
  }

  private draftDeadline: number | null = null;

  /** Đang chọn vật phẩm: bot chọn ngay; người chơi có `seconds` giây rồi tự lấy lựa chọn đầu. */
  private scheduleDraft(gapMs: number) {
    const d = this.state.draft!;
    const info = this.seatInfo(d.seat);
    const auto = this.isAuto(info);
    if (!auto && !this.turnTimer) return; // không đồng hồ: chờ người chơi chọn
    const delay = auto ? gapMs + this.delay(900) : gapMs + d.seconds * 1000;
    if (!auto) { this.draftDeadline = Date.now() + delay; this.deadline = this.draftDeadline; this.publish('game:turn', (v) => this.turnInfo(v)); }
    const version = this.state.version;
    this.timer = setTimeout(() => {
      if (this.ended || this.state.version !== version || !this.state.draft) return;
      if (info.kind === 'human') this.step({ type: 'draft_timeout', draftId: d.id }, info.seat);
      else this.step(chooseAction(redactFor(this.state, info.seat), info.level, this.botRng), info.seat);
    }, delay);
  }

  private schedule(gapMs: number) {
    if (this.timer) clearTimeout(this.timer);
    if (this.ended || this.paused) return;
    if (this.state.draft) { this.scheduleDraft(gapMs); return; }
    const t = this.state.turn;
    const info = this.seatInfo(t.seat);
    const auto = this.isAuto(info);
    let delay: number;
    if (auto) delay = gapMs + this.delay(t.phase === 'ROLL' ? 700 : 900);
    else if (this.onlyMove()) delay = gapMs + this.delay(600); // chỉ có 1 nước: tự đi
    else if (!this.turnTimer) return; // chờ người chơi vô thời hạn
    else {
      // đồng hồ lượt chạy sau khoảng nghỉ hoạt ảnh
      this.deadline = Date.now() + gapMs + this.state.config.turnSeconds * 1000;
      delay = gapMs + this.state.config.turnSeconds * 1000;
    }
    const single = !auto && this.onlyMove();
    const seatAtSchedule = t.seat, versionAtSchedule = this.state.version;
    this.timer = setTimeout(() => {
      if (this.ended || this.state.version !== versionAtSchedule || this.state.turn.seat !== seatAtSchedule) return;
      const forced = !auto && !single;
      if (forced) {
        info.timeouts += 1;
        if (info.timeouts >= 2 && info.kind === 'human') {
          info.status = 'bot';
          this.opts.emit('player:connection', { seat: info.seat, status: 'bot' });
        }
      }
      this.autoplay(info);
    }, delay);
  }

  /** Chỉ còn đúng một việc có thể làm: tự đi giúp. Còn kỹ năng thì để người chơi quyết định. */
  private onlyMove(): boolean {
    const t = this.state.turn;
    return t.phase === 'MOVE' && t.moves.length === 1 && !this.hasChoice();
  }

  /** còn kỹ năng hoặc vật phẩm để cân nhắc */
  private hasChoice() {
    return !!skillOption(this.state) || itemOptions(this.state).length > 0;
  }

  private autoplay(info: MatchSeat) {
    const t = this.state.turn;
    // người bị hết giờ hoặc vắng mặt: máy chỉ tung/đi giúp, không tiêu kỹ năng hay vật phẩm của họ
    if (info.kind === 'human') {
      // Song Mệnh hết giờ: mặc định xác định, chọn kết quả có tổng lớn hơn (hòa thì kết quả đầu)
      if (t.fate) this.step({ type: 'pick_fate', index: t.fate[1].reduce((a, b) => a + b, 0) > t.fate[0].reduce((a, b) => a + b, 0) ? 1 : 0 }, info.seat);
      else if (t.phase === 'ROLL') this.step({ type: 'roll' }, info.seat);
      else if (t.moves.length === 0) this.step({ type: 'pass' }, info.seat);
      else this.step(chooseMove(redactFor(this.state, info.seat), 'easy', this.botRng), info.seat);
      return;
    }
    // bot chỉ được biết những gì người ngồi ghế đó biết
    const seen = () => redactFor(this.state, info.seat);
    const sync = () => this.stepBot(info, chooseAction(seen(), info.level, this.botRng));
    // không có gì để cân nhắc thì không cần hỏi bộ chọn bất đồng bộ
    const trivial = !this.hasChoice() && (t.phase === 'ROLL' || t.moves.length === 1);
    if (!this.opts.chooseBotAction || trivial) { sync(); return; }
    const version = this.state.version;
    const stale = () => this.ended || this.paused || this.state.version !== version;
    this.opts.chooseBotAction(seen(), info.level).then(
      (action) => { if (!stale()) this.stepBot(info, action); },
      () => { if (!stale()) sync(); },
    );
  }

  /**
   * Bot chỉ thấy góc nhìn đã che (vd bẫy của người khác) nên có lúc chọn hành động mà trạng thái thật từ chối.
   * Hành động bị từ chối không đổi trạng thái; thay bằng nước an toàn để trận không bị đứng.
   */
  private stepBot(info: MatchSeat, action: Action) {
    const res = this.step(action, info.seat);
    if (res.ok || this.ended) return res;
    const t = this.state.turn;
    const safe: Action = this.state.draft ? { type: 'draft_timeout', draftId: this.state.draft.id }
      : t.phase === 'ROLL' ? { type: 'roll' }
      : t.moves.length === 0 ? { type: 'pass' }
      : chooseMove(redactFor(this.state, info.seat), 'easy', this.botRng);
    return this.step(safe, info.seat);
  }

  private end() {
    if (this.ended) return;
    this.destroy();
    this.deadline = null;
    this.opts.onEnd({
      matchId: this.id, ranking: this.state.ranking, seed: this.seed,
      config: this.state.config, reason: this.state.endReason ?? 'all-done', state: this.state, seats: this.seats, actions: this.actions, preset: this.preset,
    });
  }

  /** Chỉ chế độ thử nghiệm: sửa trực tiếp trạng thái (năng lượng, túi, cấp…) rồi phát lại trạng thái lượt. */
  sandboxEdit(edit: (state: MatchState) => void) {
    if (!this.opts.sandbox) throw new Error('Không ở chế độ thử nghiệm');
    if (this.ended) return;
    edit(this.state);
    this.publish('game:turn', (v) => this.turnInfo(v));
  }

  destroy() {
    this.ended = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.limitTimer) clearTimeout(this.limitTimer);
  }
}
