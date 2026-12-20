import type { RuleConfig, Seat } from '@ccn/engine';
import { HISTORY_CACHE, openPersistence, type Persistence } from './persistence.js';

export interface UserRow {
  id: string;
  publicId: string;
  displayName: string;
  recoveryKey: string; // HMAC của mã khôi phục
  recoveryLast4: string;
  recoveryConfirmed: boolean;
  passwordHash?: string;
  passwordSalt?: string;
  pwFails: number;
  pwLockUntil: number;
  createdAt: number;
  stats: { games: number; wins: number; captures: number };
}
export interface SessionRow {
  id: string;
  userId: string;
  refreshHash: string;
  prevRefreshHash?: string;
  deviceLabel: string;
  userAgent: string;
  createdAt: number;
  lastSeen: number;
  revoked: boolean;
}
export interface HistoryRow {
  matchId: string;
  endedAt: number;
  rulePreset: string;
  mapId: string;
  seed: string;
  engineVersion: number;
  characters?: Partial<Record<number, string>>;
  items?: boolean;
  contentHash: string;
  config: RuleConfig;
  seats: Seat[];
  players: { seat: number; userId?: string; name: string; bot: boolean }[];
  ranking: number[];
  turns: number;
  reason: string;
  actions: unknown[];
}
/** Trận đang chơi, đủ để dựng lại sau khi khởi động lại. `data` do Lobby định dạng. */
export interface LiveMatchRow { matchId: string; roomId: string; updatedAt: number; data: unknown }

export interface FriendRow {
  /** hai userId ghép theo thứ tự, mỗi cặp một dòng */
  id: string;
  a: string;
  b: string;
  /** người gửi lời mời */
  by: string;
  accepted: boolean;
  createdAt: number;
  /** thời điểm tin mới nhất mỗi người đã đọc */
  read: Record<string, number>;
  messages: { id: string; from: string; at: number; text?: string; emoteId?: number; inviteCode?: string }[];
}

export interface DbShape {
  friends?: Record<string, FriendRow>;
  users: Record<string, UserRow>;
  sessions: Record<string, SessionRow>;
  history: HistoryRow[];
  live?: Record<string, LiveMatchRow>;
}

/**
 * Bản sao trong RAM (đọc đồng bộ) + ghi theo lô xuống `Persistence` (JSON hoặc Postgres/Supabase).
 * Một tiến trình duy nhất sở hữu dữ liệu; không nơi nào khác đụng tới nơi lưu.
 * Sửa một hàng xong phải gọi `touchUser(u)` / `touchSession(s)`, nếu không thay đổi chỉ nằm trong RAM.
 */
export class Store {
  private byPublic = new Map<string, string>();
  private byRecovery = new Map<string, string>();
  private dirtyUsers = new Set<string>();
  private dirtySessions = new Set<string>();
  private pendingHistory: HistoryRow[] = [];
  private dirtyFriends = new Set<string>();
  private droppedFriends = new Set<string>();
  private liveBuilders = new Map<string, { roomId: string; build: () => unknown }>();
  private dirtyLive = new Set<string>();
  private droppedLive = new Set<string>();
  private timer: NodeJS.Timeout | null = null;
  private writing: Promise<void> = Promise.resolve();

  private constructor(private db: DbShape, private persistence: Persistence) {
    for (const u of Object.values(db.users)) {
      this.byPublic.set(u.publicId, u.id);
      this.byRecovery.set(u.recoveryKey, u.id);
    }
  }

  static async open(persistence?: Persistence) {
    const p = persistence ?? await openPersistence();
    return new Store(await p.load(), p);
  }

  private schedule() {
    if (this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; void this.flush(); }, 400);
  }

  /** Ghi mọi thay đổi chưa ghi. Lỗi thì giữ lại để lần sau ghi tiếp. */
  flush(): Promise<void> {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.writing = this.writing.then(async () => {
      const liveIds = [...this.dirtyLive];
      const batch = {
        users: [...this.dirtyUsers].map((id) => this.db.users[id]).filter((x): x is UserRow => !!x),
        sessions: [...this.dirtySessions].map((id) => this.db.sessions[id]).filter((x): x is SessionRow => !!x),
        history: this.pendingHistory,
        friends: [...this.dirtyFriends].flatMap((id) => this.db.friends?.[id] ?? []),
        dropFriends: [...this.droppedFriends],
        live: liveIds.flatMap((id) => {
          const b = this.liveBuilders.get(id);
          return b ? [{ matchId: id, roomId: b.roomId, updatedAt: Date.now(), data: b.build() }] : [];
        }),
        dropLive: [...this.droppedLive],
      };
      if (!batch.users.length && !batch.sessions.length && !batch.history.length && !batch.live.length && !batch.dropLive.length && !batch.friends.length && !batch.dropFriends.length) return;
      this.dirtyFriends = new Set(); this.droppedFriends = new Set();
      this.dirtyUsers = new Set(); this.dirtySessions = new Set(); this.pendingHistory = []; this.dirtyLive = new Set(); this.droppedLive = new Set();
      try { await this.persistence.save(batch); }
      catch (e) {
        console.error('[store] ghi thất bại, sẽ thử lại:', (e as Error).message);
        for (const u of batch.users) this.dirtyUsers.add(u.id);
        for (const s of batch.sessions) this.dirtySessions.add(s.id);
        this.pendingHistory = [...batch.history, ...this.pendingHistory];
        for (const l of batch.live) if (this.liveBuilders.has(l.matchId)) this.dirtyLive.add(l.matchId);
        for (const id of batch.dropLive) this.droppedLive.add(id);
        for (const f of batch.friends) this.dirtyFriends.add(f.id);
        for (const id of batch.dropFriends) this.droppedFriends.add(id);
        this.schedule();
      }
    });
    return this.writing;
  }

  async close() {
    await this.flush();
    await this.persistence.close();
  }

  // users
  addUser(u: UserRow) {
    this.db.users[u.id] = u;
    this.byPublic.set(u.publicId, u.id);
    this.byRecovery.set(u.recoveryKey, u.id);
    this.touchUser(u);
  }
  getUser(id: string) { return this.db.users[id]; }
  userByPublicId(p: string) { const id = this.byPublic.get(p); return id ? this.db.users[id] : undefined; }
  userByRecoveryKey(k: string) { const id = this.byRecovery.get(k); return id ? this.db.users[id] : undefined; }
  setRecoveryKey(u: UserRow, key: string, last4: string) {
    this.byRecovery.delete(u.recoveryKey);
    u.recoveryKey = key; u.recoveryLast4 = last4; u.recoveryConfirmed = false;
    this.byRecovery.set(key, u.id);
    this.touchUser(u);
  }
  touchUser(u: UserRow) { this.dirtyUsers.add(u.id); this.schedule(); }

  users() { return Object.values(this.db.users); }

  // bạn bè
  friend(id: string) { return this.db.friends?.[id]; }
  friendsOf(userId: string) { return Object.values(this.db.friends ?? {}).filter((f) => f.a === userId || f.b === userId); }
  saveFriend(f: FriendRow) {
    (this.db.friends ??= {})[f.id] = f;
    this.droppedFriends.delete(f.id);
    this.dirtyFriends.add(f.id);
    this.schedule();
  }
  deleteFriend(id: string) {
    delete this.db.friends?.[id];
    this.dirtyFriends.delete(id);
    this.droppedFriends.add(id);
    this.schedule();
  }

  // sessions
  addSession(s: SessionRow) { this.db.sessions[s.id] = s; this.touchSession(s); }
  getSession(id: string) { return this.db.sessions[id]; }
  sessionsOf(userId: string) { return Object.values(this.db.sessions).filter((s) => s.userId === userId && !s.revoked); }
  touchSession(...ss: SessionRow[]) { for (const s of ss) this.dirtySessions.add(s.id); this.schedule(); }

  // trận đang chơi (T505)
  /** Bắt đầu lưu một trận; `build` được gọi lúc ghi nên luôn lấy trạng thái mới nhất. */
  trackLive(matchId: string, roomId: string, build: () => unknown) {
    this.liveBuilders.set(matchId, { roomId, build });
    this.droppedLive.delete(matchId);
    this.markLive(matchId);
  }
  markLive(matchId: string) { if (this.liveBuilders.has(matchId)) { this.dirtyLive.add(matchId); this.schedule(); } }
  /** Trận đã kết thúc hoặc bị hủy hẳn: xóa khỏi nơi lưu. */
  dropLive(matchId: string) {
    this.liveBuilders.delete(matchId); this.dirtyLive.delete(matchId);
    this.droppedLive.add(matchId); this.schedule();
  }
  /** Ngừng theo dõi mà không xóa (tắt server có chủ đích để lần sau khôi phục). */
  detachLive(matchId: string) { this.liveBuilders.delete(matchId); }
  /** Các trận dở dang đã nạp lúc khởi động. */
  liveRows(): LiveMatchRow[] { return Object.values(this.db.live ?? {}); }

  // history
  addHistory(h: HistoryRow) {
    this.db.history.push(h);
    if (this.db.history.length > HISTORY_CACHE) this.db.history.splice(0, this.db.history.length - HISTORY_CACHE);
    this.pendingHistory.push(h);
    this.schedule();
  }
  historyOf(userId: string, limit = 30) {
    return this.db.history.filter((h) => h.players.some((p) => p.userId === userId)).slice(-limit).reverse();
  }
  historyById(id: string) { return this.db.history.find((h) => h.matchId === id); }
}
