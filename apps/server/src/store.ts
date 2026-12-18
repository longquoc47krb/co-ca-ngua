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
export interface DbShape {
  users: Record<string, UserRow>;
  sessions: Record<string, SessionRow>;
  history: HistoryRow[];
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
      const batch = {
        users: [...this.dirtyUsers].map((id) => this.db.users[id]).filter((x): x is UserRow => !!x),
        sessions: [...this.dirtySessions].map((id) => this.db.sessions[id]).filter((x): x is SessionRow => !!x),
        history: this.pendingHistory,
      };
      if (!batch.users.length && !batch.sessions.length && !batch.history.length) return;
      this.dirtyUsers = new Set(); this.dirtySessions = new Set(); this.pendingHistory = [];
      try { await this.persistence.save(batch); }
      catch (e) {
        console.error('[store] ghi thất bại, sẽ thử lại:', (e as Error).message);
        for (const u of batch.users) this.dirtyUsers.add(u.id);
        for (const s of batch.sessions) this.dirtySessions.add(s.id);
        this.pendingHistory = [...batch.history, ...this.pendingHistory];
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

  // sessions
  addSession(s: SessionRow) { this.db.sessions[s.id] = s; this.touchSession(s); }
  getSession(id: string) { return this.db.sessions[id]; }
  sessionsOf(userId: string) { return Object.values(this.db.sessions).filter((s) => s.userId === userId && !s.revoked); }
  touchSession(...ss: SessionRow[]) { for (const s of ss) this.dirtySessions.add(s.id); this.schedule(); }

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
