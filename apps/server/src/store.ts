import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RuleConfig, Seat } from '@ccn/engine';
import { config } from './config.js';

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
interface DbShape {
  users: Record<string, UserRow>;
  sessions: Record<string, SessionRow>;
  history: HistoryRow[];
}

/**
 * Lưu trữ tệp JSON cho V1 (một tiến trình). Giao diện này là chỗ để thay bằng PostgreSQL + Redis
 * khi chạy nhiều tiến trình (mục 12/14 của GDD) — không nơi nào khác đụng tới tệp.
 */
export class Store {
  private db: DbShape = { users: {}, sessions: {}, history: [] };
  private file = join(config.dataDir, 'db.json');
  private timer: NodeJS.Timeout | null = null;
  private byPublic = new Map<string, string>();
  private byRecovery = new Map<string, string>();

  constructor() {
    if (config.persist && existsSync(this.file)) {
      try { this.db = JSON.parse(readFileSync(this.file, 'utf8')); } catch { /* bỏ qua tệp hỏng */ }
    }
    for (const u of Object.values(this.db.users)) {
      this.byPublic.set(u.publicId, u.id);
      this.byRecovery.set(u.recoveryKey, u.id);
    }
  }

  private dirty() {
    if (!config.persist || this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; this.flush(); }, 400);
  }
  flush() {
    if (!config.persist) return;
    const tmp = this.file + '.tmp';
    writeFileSync(tmp, JSON.stringify(this.db));
    renameSync(tmp, this.file);
  }

  // users
  addUser(u: UserRow) {
    this.db.users[u.id] = u;
    this.byPublic.set(u.publicId, u.id);
    this.byRecovery.set(u.recoveryKey, u.id);
    this.dirty();
  }
  getUser(id: string) { return this.db.users[id]; }
  userByPublicId(p: string) { const id = this.byPublic.get(p); return id ? this.db.users[id] : undefined; }
  userByRecoveryKey(k: string) { const id = this.byRecovery.get(k); return id ? this.db.users[id] : undefined; }
  setRecoveryKey(u: UserRow, key: string, last4: string) {
    this.byRecovery.delete(u.recoveryKey);
    u.recoveryKey = key; u.recoveryLast4 = last4; u.recoveryConfirmed = false;
    this.byRecovery.set(key, u.id);
    this.dirty();
  }
  touchUser() { this.dirty(); }

  // sessions
  addSession(s: SessionRow) { this.db.sessions[s.id] = s; this.dirty(); }
  getSession(id: string) { return this.db.sessions[id]; }
  sessionsOf(userId: string) { return Object.values(this.db.sessions).filter((s) => s.userId === userId && !s.revoked); }
  touchSession() { this.dirty(); }

  // history
  addHistory(h: HistoryRow) {
    this.db.history.push(h);
    if (this.db.history.length > 2000) this.db.history.splice(0, this.db.history.length - 2000);
    this.dirty();
  }
  historyOf(userId: string, limit = 30) {
    return this.db.history.filter((h) => h.players.some((p) => p.userId === userId)).slice(-limit).reverse();
  }
  historyById(id: string) { return this.db.history.find((h) => h.matchId === id); }
}
