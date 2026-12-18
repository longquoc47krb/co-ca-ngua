import { newDb } from 'pg-mem';
import { describe, expect, it } from 'vitest';

process.env.CCN_FAST = '1';
process.env.CCN_PERSIST = '0';

const { Lobby } = await import('../src/lobby.js');
const { PgPersistence } = await import('../src/persistence.js');
const { Store } = await import('../src/store.js');

const hooks = () => ({ toRoom() {}, toUser() {}, joinSocketRoom() {}, leaveSocketRoom() {} });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (cond: () => boolean, ms = 90_000) => { const t = Date.now(); while (!cond()) { if (Date.now() - t > ms) throw new Error('quá hạn chờ: ' + cond.toString()); await sleep(25); } };

async function freshPg() {
  const { Pool } = newDb().adapters.createPg();
  const p = new PgPersistence(new Pool());
  await p.migrate({ lockdown: false });
  return p;
}
const user = () => ({
  id: 'u1', publicId: 'P1', displayName: 'Người một', recoveryKey: 'rk', recoveryLast4: 'ABCD', recoveryConfirmed: false,
  pwFails: 0, pwLockUntil: 0, createdAt: 1, stats: { games: 0, wins: 0, captures: 0 },
});
const me = { userId: 'u1', pid: 'P1', name: 'Người một' };

/** Một phòng một người + một máy, người chơi rớt mạng để máy đi thay, nên trận tự chạy. */
function startRoom(lobby: InstanceType<typeof Lobby>) {
  lobby.create(me, { rulePreset: 'nhanh', maxPlayers: 2 });
  lobby.addBot('u1', 'easy');
  lobby.requestStart('u1');
  lobby.detach('u1');
  return lobby.roomOf('u1')!;
}

describe('T505: khôi phục trận sau khi server khởi động lại', () => {
  it('trận đang chơi được dựng lại đúng và chơi tiếp đến hết', async () => {
    const p = await freshPg();
    const a = await Store.open(p);
    a.addUser(user());
    const lobbyA = new Lobby(hooks(), a);
    const roomA = startRoom(lobbyA);
    const matchA = roomA.match!;
    await until(() => matchA.actions.length >= 30);

    lobbyA.shutdown();      // tắt có chủ đích: không được xóa trận khỏi nơi lưu
    await a.flush();
    const saved = matchA.actions.length;
    const stateA = matchA.state;

    const b = await Store.open(p);
    expect(b.liveRows()).toHaveLength(1);
    const lobbyB = new Lobby(hooks(), b);
    expect(lobbyB.restoreLive()).toEqual({ restored: 1, dropped: 0 });

    const roomB = lobbyB.roomOf('u1')!;
    expect(roomB.id).toBe(roomA.id);
    expect(roomB.inviteCode).toBe(roomA.inviteCode);
    expect(roomB.status).toBe('PLAYING');
    expect(roomB.match!.id).toBe(matchA.id);
    expect(roomB.match!.seed).toBe(matchA.seed);
    expect(roomB.match!.actions.length).toBeGreaterThanOrEqual(saved - 2); // ghi trễ ≤ 0,4 giây có thể thiếu vài nước cuối
    expect(roomB.match!.actions.slice(0, saved - 2)).toEqual(matchA.actions.slice(0, saved - 2));
    expect(stateA.config).toEqual(roomB.match!.state.config);
    expect(roomB.slots.find((s) => s?.kind === 'human')?.online).toBe(false);

    // người chơi nối lại: vào đúng trận cũ
    expect(lobbyB.attach('u1')).toBe(roomB);
    expect(roomB.match!.seatOfUser('u1')?.status).toBe('online');
    lobbyB.detach('u1'); // rồi lại rớt để máy chơi nốt

    await until(() => roomB.match!.ended || roomB.status === 'CLOSED');
    expect(roomB.status).toBe('CLOSED');
    await b.flush();
    expect(b.historyOf('u1')).toHaveLength(1);

    const c = await Store.open(p);
    expect(c.liveRows()).toHaveLength(0); // kết thúc thì xóa khỏi nơi lưu
    expect(c.historyOf('u1')).toHaveLength(1);
    lobbyB.shutdown();
  }, 120_000);

  it('hủy phòng thật sự (không phải tắt server) thì không khôi phục', async () => {
    const p = await freshPg();
    const a = await Store.open(p);
    a.addUser(user());
    const lobby = new Lobby(hooks(), a);
    const room = startRoom(lobby);
    await until(() => room.match!.actions.length >= 3);
    await a.flush();
    expect((await Store.open(p)).liveRows()).toHaveLength(1);
    lobby.destroy(room);
    await a.flush();
    expect((await Store.open(p)).liveRows()).toHaveLength(0);
    lobby.shutdown();
  }, 30_000);

  it('bản ghi hỏng hoặc của engine khác bị bỏ, server vẫn lên', async () => {
    const p = await freshPg();
    const a = await Store.open(p);
    a.addUser(user());
    a.trackLive('m-bad', 'r-bad', () => ({ v: 1, engineVersion: -1 }));
    a.trackLive('m-junk', 'r-junk', () => ({ rác: true }));
    await a.flush();
    const b = await Store.open(p);
    const lobby = new Lobby(hooks(), b);
    expect(lobby.restoreLive()).toEqual({ restored: 0, dropped: 2 });
    await b.flush();
    expect((await Store.open(p)).liveRows()).toHaveLength(0);
    lobby.shutdown();
  });
});
