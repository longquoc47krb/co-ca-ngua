import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { config } from './config.js';
import type { DbShape, FriendRow, HistoryRow, LiveMatchRow, SessionRow, UserRow } from './store.js';

/** Một lô thay đổi chưa ghi. */
export interface Batch { users: UserRow[]; sessions: SessionRow[]; history: HistoryRow[]; live: LiveMatchRow[]; dropLive: string[]; friends: FriendRow[]; dropFriends: string[] }

/** Nơi cất dữ liệu bền. `Store` giữ bản sao trong RAM và chỉ gọi `save` theo lô. */
export interface Persistence {
  load(): Promise<DbShape>;
  save(batch: Batch): Promise<void>;
  close(): Promise<void>;
}

export const HISTORY_CACHE = 2000;

export class MemoryPersistence implements Persistence {
  async load(): Promise<DbShape> { return { users: {}, sessions: {}, history: [], live: {} }; }
  async save() {}
  async close() {}
}

export class JsonPersistence implements Persistence {
  private file = join(config.dataDir, 'db.json');
  private snapshot: DbShape = { users: {}, sessions: {}, history: [], live: {} };
  async load(): Promise<DbShape> {
    if (existsSync(this.file)) {
      try { this.snapshot = JSON.parse(readFileSync(this.file, 'utf8')); } catch { /* bỏ qua tệp hỏng */ }
    }
    this.snapshot.live ??= {};
    return this.snapshot;
  }
  async save(b: Batch) {
    for (const u of b.users) this.snapshot.users[u.id] = u;
    for (const s of b.sessions) this.snapshot.sessions[s.id] = s;
    this.snapshot.live ??= {};
    for (const l of b.live) this.snapshot.live[l.matchId] = l;
    for (const id of b.dropLive) delete this.snapshot.live[id];
    this.snapshot.friends ??= {};
    for (const f of b.friends) this.snapshot.friends[f.id] = f;
    for (const id of b.dropFriends) delete this.snapshot.friends[id];
    for (const h of b.history) if (!this.snapshot.history.some((x) => x.matchId === h.matchId)) this.snapshot.history.push(h);
    if (this.snapshot.history.length > HISTORY_CACHE) this.snapshot.history.splice(0, this.snapshot.history.length - HISTORY_CACHE);
    const tmp = this.file + '.tmp';
    writeFileSync(tmp, JSON.stringify(this.snapshot));
    renameSync(tmp, this.file);
  }
  async close() {}
}

export const SCHEMA = `
create table if not exists users (
  id text primary key,
  public_id text not null unique,
  display_name text not null,
  recovery_key text not null unique,
  recovery_last4 text not null,
  recovery_confirmed boolean not null default false,
  password_hash text,
  password_salt text,
  pw_fails integer not null default 0,
  pw_lock_until bigint not null default 0,
  created_at bigint not null,
  stats jsonb not null
);
create table if not exists sessions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  refresh_hash text not null,
  prev_refresh_hash text,
  device_label text not null default '',
  user_agent text not null default '',
  created_at bigint not null,
  last_seen bigint not null,
  revoked boolean not null default false
);
create index if not exists sessions_user_idx on sessions(user_id);
create table if not exists history (
  match_id text primary key,
  ended_at bigint not null,
  data jsonb not null
);
create index if not exists history_ended_idx on history(ended_at);
create table if not exists live_matches (
  match_id text primary key,
  room_id text not null,
  updated_at bigint not null,
  data jsonb not null
);
create table if not exists friendships (
  pair_id text primary key,
  user_a text not null references users(id) on delete cascade,
  user_b text not null references users(id) on delete cascade,
  data jsonb not null
);
`;

/** Supabase bật PostgREST cho schema public; khóa RLS để khóa anon/authenticated không đọc được. Server nối bằng vai trò chủ nên không bị chặn. */
const LOCKDOWN = `
alter table users enable row level security;
alter table sessions enable row level security;
alter table history enable row level security;
alter table live_matches enable row level security;
alter table friendships enable row level security;
`;

const isLocal = (url: string) => /@(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url);

export class PgPersistence implements Persistence {
  constructor(private pool: pg.Pool) {}

  static fromUrl(url: string) {
    const pool = new pg.Pool({
      connectionString: url,
      max: 4,
      connectionTimeoutMillis: 10_000,
      ssl: isLocal(url) ? undefined : { rejectUnauthorized: false },
    });
    pool.on('error', (e) => console.error('[pg]', e.message));
    return new PgPersistence(pool);
  }

  async migrate(opts: { lockdown?: boolean } = { lockdown: true }) {
    await this.pool.query(SCHEMA);
    if (opts.lockdown) await this.pool.query(LOCKDOWN);
  }

  async load(): Promise<DbShape> {
    const db: DbShape = { users: {}, sessions: {}, history: [], live: {} };
    for (const r of (await this.pool.query('select * from users')).rows) {
      db.users[r.id] = {
        id: r.id, publicId: r.public_id, displayName: r.display_name, recoveryKey: r.recovery_key, recoveryLast4: r.recovery_last4,
        recoveryConfirmed: r.recovery_confirmed, passwordHash: r.password_hash ?? undefined, passwordSalt: r.password_salt ?? undefined,
        pwFails: r.pw_fails, pwLockUntil: Number(r.pw_lock_until), createdAt: Number(r.created_at), stats: r.stats,
      };
    }
    for (const r of (await this.pool.query('select * from sessions where revoked = false')).rows) {
      db.sessions[r.id] = {
        id: r.id, userId: r.user_id, refreshHash: r.refresh_hash, prevRefreshHash: r.prev_refresh_hash ?? undefined,
        deviceLabel: r.device_label, userAgent: r.user_agent, createdAt: Number(r.created_at), lastSeen: Number(r.last_seen), revoked: false,
      };
    }
    const hist = await this.pool.query('select data from history order by ended_at desc limit $1', [HISTORY_CACHE]);
    db.history = hist.rows.map((r) => r.data as HistoryRow).reverse();
    db.friends = {};
    for (const r of (await this.pool.query('select data from friendships')).rows) db.friends[r.data.id] = r.data as FriendRow;
    for (const r of (await this.pool.query('select * from live_matches')).rows) {
      db.live![r.match_id] = { matchId: r.match_id, roomId: r.room_id, updatedAt: Number(r.updated_at), data: r.data };
    }
    return db;
  }

  async save(b: Batch) {
    const c = await this.pool.connect();
    try {
      await c.query('begin');
      for (const u of b.users) {
        await c.query(
          `insert into users (id, public_id, display_name, recovery_key, recovery_last4, recovery_confirmed, password_hash, password_salt, pw_fails, pw_lock_until, created_at, stats)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           on conflict (id) do update set display_name=$3, recovery_key=$4, recovery_last4=$5, recovery_confirmed=$6, password_hash=$7, password_salt=$8, pw_fails=$9, pw_lock_until=$10, stats=$12`,
          [u.id, u.publicId, u.displayName, u.recoveryKey, u.recoveryLast4, u.recoveryConfirmed, u.passwordHash ?? null, u.passwordSalt ?? null, u.pwFails, u.pwLockUntil, u.createdAt, JSON.stringify(u.stats)],
        );
      }
      for (const s of b.sessions) {
        await c.query(
          `insert into sessions (id, user_id, refresh_hash, prev_refresh_hash, device_label, user_agent, created_at, last_seen, revoked)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           on conflict (id) do update set refresh_hash=$3, prev_refresh_hash=$4, last_seen=$8, revoked=$9`,
          [s.id, s.userId, s.refreshHash, s.prevRefreshHash ?? null, s.deviceLabel, s.userAgent, s.createdAt, s.lastSeen, s.revoked],
        );
      }
      for (const h of b.history) {
        await c.query('insert into history (match_id, ended_at, data) values ($1,$2,$3) on conflict (match_id) do nothing', [h.matchId, h.endedAt, JSON.stringify(h)]);
      }
      for (const l of b.live) {
        await c.query(
          `insert into live_matches (match_id, room_id, updated_at, data) values ($1,$2,$3,$4)
           on conflict (match_id) do update set updated_at=$3, data=$4`,
          [l.matchId, l.roomId, l.updatedAt, JSON.stringify(l.data)],
        );
      }
      for (const id of b.dropLive) await c.query('delete from live_matches where match_id = $1', [id]);
      for (const f of b.friends) {
        await c.query('insert into friendships (pair_id, user_a, user_b, data) values ($1,$2,$3,$4) on conflict (pair_id) do update set data=$4', [f.id, f.a, f.b, JSON.stringify(f)]);
      }
      for (const id of b.dropFriends) await c.query('delete from friendships where pair_id = $1', [id]);
      await c.query('commit');
    } catch (e) {
      await c.query('rollback').catch(() => {});
      throw e;
    } finally {
      c.release();
    }
  }

  async close() { await this.pool.end(); }
}

/** DATABASE_URL (Supabase/Postgres) nếu có; không thì tệp JSON; CCN_PERSIST=0 thì chỉ RAM. */
export async function openPersistence(): Promise<Persistence> {
  if (config.persist && config.databaseUrl) {
    const p = PgPersistence.fromUrl(config.databaseUrl);
    await p.migrate();
    return p;
  }
  return config.persist ? new JsonPersistence() : new MemoryPersistence();
}
