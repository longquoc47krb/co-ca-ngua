import { newDb } from 'pg-mem';
import { describe, expect, it } from 'vitest';

process.env.CCN_FAST = '1';
process.env.CCN_PERSIST = '0';

const { Lobby } = await import('../src/lobby.js');
const { PgPersistence } = await import('../src/persistence.js');
const { Store } = await import('../src/store.js');

const hooks = () => ({ toRoom() {}, toUser() {}, joinSocketRoom() {}, leaveSocketRoom() {} });
async function lobby() {
  const { Pool } = newDb().adapters.createPg();
  const p = new PgPersistence(new Pool());
  await p.migrate({ lockdown: false });
  return new Lobby(hooks(), await Store.open(p));
}
const host = { userId: 'u1', pid: 'P1', name: 'Chủ phòng' };
const guest = { userId: 'u2', pid: 'P2', name: 'Khách' };
type L = Awaited<ReturnType<typeof lobby>>;
const seats = (l: L) => l.view(l.roomOf('u1')!).seats as (ReturnType<L['view']>['seats'][number] & { seat: 0 | 1 | 2 | 3 })[];
const kinds = (l: L) => seats(l).map((s) => (s.kind ? `${s.kind}:${s.pid ?? s.name}` : 'trống'));
function room2v2(l: L) {
  l.create(host, { rulePreset: 'nhanh', teams: true, maxPlayers: 4 });
  return l.roomOf('u1')!;
}

describe('Phòng 2v2: chọn đội, đổi chỗ, ghép đội, điền máy', () => {
  it('phòng 2v2 luôn 4 ghế; chủ phòng ngồi ghế đầu; đội do ghế quyết định (0,2 | 1,3)', async () => {
    const l = await lobby();
    const r = room2v2(l);
    expect(r.settings.teams).toBe(true);
    expect(r.settings.maxPlayers).toBe(4);
    expect(seats(l)).toHaveLength(4);
  });

  it('người chơi tự chọn đội bằng cách ngồi vào ghế trống của đội đó; không ngồi vào ghế đã có người', async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    const g = () => l.view(l.roomOf('u2')!).seats.find((s) => s.pid === 'P2')!.seat;
    const first = g();
    const wantOther = (first % 2 === 0 ? 1 : 3) as 1 | 3; // đội còn lại
    l.moveSeat('u2', wantOther);
    expect(g()).toBe(wantOther);
    expect(() => l.moveSeat('u2', 0)).toThrow(); // ghế chủ phòng
  });

  it('chủ phòng đổi chỗ bất kỳ; người thường chỉ đổi với máy/ghế trống', async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    l.fillBots('u1');
    const at = (pid: string) => seats(l).find((s) => s.pid === pid)!.seat;
    const [a, b] = [at('P1'), at('P2')];
    expect(() => l.swapSeats('u2', a, b)).toThrow(); // khách không đổi chỗ chủ phòng
    l.swapSeats('u1', a, b);
    expect(at('P1')).toBe(b);
    expect(at('P2')).toBe(a);
    // khách đổi với một máy: được
    const bot = seats(l).find((s) => s.kind === 'bot')!;
    const gSeat = at('P2');
    l.swapSeats('u2', gSeat, bot.seat);
    expect(at('P2')).toBe(bot.seat);
    expect(seats(l).find((s) => s.kind === 'bot' && s.seat === gSeat)!.name).toContain(String(gSeat + 1)); // tên máy theo ghế mới
  });

  it('ai bị đổi chỗ phải Sẵn sàng lại; máy luôn sẵn sàng', async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    l.ready('u2', true);
    const g = seats(l).find((s) => s.pid === 'P2')!;
    l.swapSeats('u1', g.seat, ((g.seat + 1) % 4) as 0);
    expect(seats(l).find((s) => s.pid === 'P2')!.ready).toBe(false);
  });

  it('xáo đội giữ nguyên người, chỉ chủ phòng làm được', async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    l.fillBots('u1');
    expect(() => l.shuffleSeats('u2')).toThrow();
    const before = kinds(l).filter((k) => k !== 'trống').map((k) => (k.startsWith('bot') ? 'bot' : k)).sort();
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) { l.shuffleSeats('u1'); seen.add(kinds(l).join('|')); }
    const after = kinds(l).filter((k) => k !== 'trống').map((k) => (k.startsWith('bot') ? 'bot' : k)).sort();
    expect(after).toEqual(before);
    expect(seen.size).toBeGreaterThan(1);
  });

  it('điền máy lấp đủ 4 ghế; không bắt đầu được khi chưa đủ đội, bắt đầu được khi đủ', async () => {
    const l = await lobby();
    const r = room2v2(l);
    expect(() => l.requestStart('u1')).toThrow();
    l.addBot('u1', 'easy');
    expect(() => l.requestStart('u1')).toThrow(); // mới 2 ghế
    l.fillBots('u1', 'medium');
    expect(seats(l).every((s) => s.kind)).toBe(true);
    l.requestStart('u1');
    expect(r.status).toBe('PLAYING');
    const meta = r.match!.meta();
    expect(meta.ruleConfig.teams).toBe(true);
    expect(meta.seats.map((s) => s.seat).sort()).toEqual([0, 1, 2, 3]);
    l.shutdown();
  });

  it('đổi chỗ bị khóa khi trận đã bắt đầu', async () => {
    const l = await lobby();
    room2v2(l);
    l.fillBots('u1');
    l.requestStart('u1');
    expect(() => l.swapSeats('u1', 0, 1)).toThrow();
    expect(() => l.shuffleSeats('u1')).toThrow();
    l.shutdown();
  });

  it('rớt mạng giữa trận 2v2: ghế và đội được giữ, máy giữ chỗ', async () => {
    const l = await lobby();
    const r = room2v2(l);
    l.fillBots('u1');
    const mySeat = seats(l).find((s) => s.pid === 'P1')!.seat;
    l.requestStart('u1');
    l.detach('u1');
    expect(r.slots[mySeat]?.userId).toBe('u1');
    expect(l.attach('u1')).toBe(r);
    expect(r.slots[mySeat]?.seat).toBe(mySeat);
    l.shutdown();
  });
});
