import { newDb } from 'pg-mem';
import { describe, expect, it } from 'vitest';
import { PgPersistence } from '../src/persistence.js';
import { Store, type HistoryRow, type SessionRow, type UserRow } from '../src/store.js';

const user = (id: string): UserRow => ({
  id, publicId: `P-${id}`, displayName: `Người ${id}`, recoveryKey: `rk-${id}`, recoveryLast4: 'ABCD', recoveryConfirmed: false,
  pwFails: 0, pwLockUntil: 0, createdAt: 1000, stats: { games: 0, wins: 0, captures: 0 },
});
const session = (id: string, userId: string): SessionRow => ({
  id, userId, refreshHash: `h-${id}`, deviceLabel: 'máy', userAgent: 'ua', createdAt: 1000, lastSeen: 1000, revoked: false,
});
const history = (matchId: string, userId: string, endedAt: number): HistoryRow => ({
  matchId, endedAt, rulePreset: 'standard', mapId: 'san-dinh', seed: 's', engineVersion: 1, contentHash: 'c',
  config: {} as HistoryRow['config'], seats: [0, 1], players: [{ seat: 0, userId, name: 'A', bot: false }], ranking: [0], turns: 3, reason: 'win', actions: [],
});

async function freshPg() {
  const { Pool } = newDb().adapters.createPg();
  const p = new PgPersistence(new Pool());
  await p.migrate({ lockdown: false }); // pg-mem chưa hỗ trợ RLS
  return p;
}

describe('Postgres persistence', () => {
  it('ghi rồi mở lại: người dùng, phiên và lịch sử còn nguyên', async () => {
    const p = await freshPg();
    const a = await Store.open(p);
    const u = user('u1');
    a.addUser(u);
    a.addSession(session('s1', 'u1'));
    a.addHistory(history('m1', 'u1', 5));
    await a.flush();

    const b = await Store.open(p);
    expect(b.getUser('u1')?.displayName).toBe('Người u1');
    expect(b.userByPublicId('P-u1')?.id).toBe('u1');
    expect(b.userByRecoveryKey('rk-u1')?.id).toBe('u1');
    expect(b.getSession('s1')?.refreshHash).toBe('h-s1');
    expect(b.historyOf('u1').map((h) => h.matchId)).toEqual(['m1']);
  });

  it('sửa hàng rồi touch thì lần mở sau thấy giá trị mới; phiên đã thu hồi không nạp lại', async () => {
    const p = await freshPg();
    const a = await Store.open(p);
    const u = user('u1'); const s = session('s1', 'u1');
    a.addUser(u); a.addSession(s); await a.flush();
    u.displayName = 'Tên mới'; u.stats.wins = 3; a.touchUser(u);
    s.revoked = true; a.touchSession(s);
    await a.flush();

    const b = await Store.open(p);
    expect(b.getUser('u1')?.displayName).toBe('Tên mới');
    expect(b.getUser('u1')?.stats.wins).toBe(3);
    expect(b.getSession('s1')).toBeUndefined();
  });

  it('lịch sử trùng matchId không ghi hai lần và trả theo thứ tự mới nhất trước', async () => {
    const p = await freshPg();
    const a = await Store.open(p);
    a.addUser(user('u1'));
    a.addHistory(history('m1', 'u1', 1)); a.addHistory(history('m2', 'u1', 2));
    await a.flush();
    a.addHistory(history('m2', 'u1', 2));
    await a.flush();
    const b = await Store.open(p);
    expect(b.historyOf('u1').map((h) => h.matchId)).toEqual(['m2', 'm1']);
  });

  it('ghi lỗi thì giữ lại và ghi lại ở lần sau', async () => {
    const p = await freshPg();
    const real = p.save.bind(p);
    let fail = true;
    p.save = async (b) => { if (fail) { fail = false; throw new Error('mất mạng'); } return real(b); };
    const a = await Store.open(p);
    a.addUser(user('u1'));
    await a.flush();            // lần này lỗi
    await a.flush();            // lần này phải ghi lại đúng dữ liệu cũ
    const b = await Store.open(p);
    expect(b.getUser('u1')).toBeDefined();
  });
});
