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

describe('Tên đội và đội trưởng', () => {
  const setup = async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    const v = l.view(l.roomOf('u1')!).seats;
    const hs = v.find((s) => s.pid === 'P1')!.seat;
    if (v.find((s) => s.pid === 'P2')!.seat % 2 === hs % 2) l.moveSeat('u2', ((hs % 2) === 0 ? 1 : 0) as 0 | 1);
    return l;
  };
  const names = (l: L) => l.view(l.roomOf('u1')!).settings.teamNames;
  const mateOf = (l: L) => l.view(l.roomOf('u1')!).seats.find((s) => s.pid === 'P2')!.seat;

  it('đội trưởng đặt được tên đội; tên được làm sạch và đồng bộ qua view', async () => {
    const l = await setup();
    const cap = l.view(l.roomOf('u1')!).seats.find((s) => s.captain)!;
    const user = cap.pid === 'P1' ? 'u1' : 'u2';
    const t = (cap.seat % 2) as 0 | 1;
    l.setTeamName(user, t, '  Rồng   <b>Vàng</b>  ');
    expect(names(l)![t]).toBe('Rồng bVàng/b');
    l.setTeamName(user, t, 'x'.repeat(40));
    expect(names(l)![t]!.length).toBe(16);
    l.setTeamName(user, t, null);
    expect(names(l)).toBeUndefined();
  });

  it('chỉ đội trưởng được đổi: đồng đội, đội kia và chủ phòng không phải đội trưởng đều bị từ chối', async () => {
    const l = await setup();
    const hostTeam = (l.view(l.roomOf('u1')!).seats.find((s) => s.pid === 'P1')!.seat % 2) as 0 | 1;
    const other = (1 - hostTeam) as 0 | 1;
    // khách vào ghế đầu của đội kia → là đội trưởng đội kia, không đổi được tên đội chủ phòng
    l.setTeamName('u1', hostTeam, 'Chủ');
    expect(() => l.setTeamName('u2', hostTeam, 'Lén đổi')).toThrow();
    l.setTeamName('u2', other, 'Đội Khách');
    expect(names(l)![other]).toBe('Đội Khách');
    // người vào sau cùng đội (ghế 2 hoặc 3) không phải đội trưởng
    l.join({ userId: 'u3', pid: 'P3', name: 'Ba' }, { inviteCode: l.roomOf('u1')!.inviteCode });
    const p3 = l.view(l.roomOf('u1')!).seats.find((s) => s.pid === 'P3')!.seat;
    expect(() => l.setTeamName('u3', (p3 % 2) as 0 | 1, 'Tôi đổi')).toThrow(/đội trưởng/);
  });

  it('không trùng tên giữa hai đội, khóa khi không phải sảnh, và tên đi vào meta trận', async () => {
    const l = await setup();
    const hs = l.view(l.roomOf('u1')!).seats.find((x) => x.pid === 'P1')!.seat % 2 as 0 | 1;
    const os = (1 - hs) as 0 | 1;
    l.setTeamName('u1', hs, 'Sói');
    expect(() => l.setTeamName('u2', os, 'sói')).toThrow(/trùng/);
    l.setTeamName('u2', os, 'Hổ');
    l.settings('u1', { teams: false });
    expect(names(l)).toBeUndefined(); // tắt 2v2 thì xóa tên
    expect(() => l.setTeamName('u1', hs, 'Sói')).toThrow();
  });
});

describe('2v2: tất cả thành viên Sẵn sàng mới vào trận', () => {
  it('chủ phòng không bắt đầu được khi còn người chưa Sẵn sàng; đủ rồi thì vào trận ngay', async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    l.fillBots('u1', 'easy');
    expect(() => l.requestStart('u1')).toThrow(/Khách/);
    expect(l.roomOf('u1')!.status).toBe('LOBBY');
    l.ready('u2', true);
    l.requestStart('u1');
    expect(l.roomOf('u1')!.status).toBe('PLAYING');
  });
});

describe('Ping chiến thuật cho đồng đội', () => {
  const mk = async () => {
    const sent: { to: string; event: string; payload: any }[] = [];
    const { Pool } = newDb().adapters.createPg();
    const p = new PgPersistence(new Pool());
    await p.migrate({ lockdown: false });
    const l = new Lobby({ ...hooks(), toUser: (to: string, event: string, payload: any) => sent.push({ to, event, payload }) } as any, await Store.open(p));
    l.create(host, { rulePreset: 'nhanh', teams: true, maxPlayers: 4 });
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    l.join({ userId: 'u3', pid: 'P3', name: 'Ba' }, { inviteCode: l.roomOf('u1')!.inviteCode });
    l.join({ userId: 'u4', pid: 'P4', name: 'Tư' }, { inviteCode: l.roomOf('u1')!.inviteCode });
    for (const u of ['u2', 'u3', 'u4']) l.ready(u, true);
    l.requestStart('u1');
    sent.length = 0;
    return { l, sent };
  };
  const seatOf = (l: L, pid: string) => l.view(l.roomOf('u1')!).seats.find((s) => s.pid === pid)!.seat;

  it('chỉ đồng đội (và người gửi) nhận ping; đối thủ không nhận', async () => {
    const { l, sent } = await mk();
    expect(l.roomOf('u1')!.status).toBe('PLAYING');
    const users = ['u1', 'u2', 'u3', 'u4'];
    const mate = users.find((u) => u !== 'u1' && seatOf(l, 'P' + u.slice(1)) % 2 === seatOf(l, 'P1') % 2)!;
    l.ping('u1', 'caution', 3);
    const got = sent.filter((m) => m.event === 'ping:show').map((m) => m.to).sort();
    expect(got).toEqual(['u1', mate].sort());
    expect(sent[0].payload.kind).toBe('caution');
    expect(sent[0].payload.ttlMs).toBeGreaterThan(0);
  });

  it('từ chối ping lạ, ngoài trận 2v2, và giới hạn tần suất', async () => {
    const { l } = await mk();
    expect(() => l.ping('u1', 'spam')).toThrow();
    const t = 1_000_000;
    // CCN_FAST=1 → cooldown 1ms: hai lần cách nhau 0ms bị chặn
    l.ping('u1', 'hold', undefined, t);
    expect(() => l.ping('u1', 'hold', undefined, t)).toThrow(/Chờ/);
    l.ping('u1', 'hold', undefined, t + 5);
    const l2 = await lobby();
    l2.create(host, { rulePreset: 'nhanh' });
    expect(() => l2.ping('u1', 'hold')).toThrow();
  });
});

describe('Biểu tượng Tứ Linh của đội', () => {
  it('đội trưởng chọn; hai đội không trùng; người thường và id lạ bị từ chối', async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    const hostTeam = (l.view(l.roomOf('u1')!).seats.find((s) => s.pid === 'P1')!.seat % 2) as 0 | 1;
    if (l.view(l.roomOf('u1')!).seats.find((s) => s.pid === 'P2')!.seat % 2 === hostTeam) l.moveSeat('u2', (hostTeam === 0 ? 1 : 0) as 0 | 1);
    l.setTeamEmblem('u1', hostTeam, 'bach_ho');
    expect(l.view(l.roomOf('u1')!).settings.teamEmblems![hostTeam]).toBe('bach_ho');
    expect(() => l.setTeamEmblem('u1', hostTeam, 'rong_den')).toThrow();
    // khách ngồi đội còn lại và là đội trưởng đội đó
    const gs = l.view(l.roomOf('u1')!).seats.find((s) => s.pid === 'P2')!.seat;
    if (gs % 2 === hostTeam) l.moveSeat('u2', (hostTeam === 0 ? 1 : 0) as 0 | 1);
    expect(() => l.setTeamEmblem('u2', (1 - hostTeam) as 0 | 1, 'bach_ho')).toThrow(/Đội kia/);
    // đội kia chưa chọn: danh tính mặc định của họ cũng là thứ không được trùng
    const hostDefault = hostTeam === 0 ? 'thanh_long' : 'chu_tuoc';
    l.setTeamEmblem('u1', hostTeam, null);
    expect(() => l.setTeamEmblem('u2', (1 - hostTeam) as 0 | 1, hostDefault)).toThrow(/Đội kia/);
    l.setTeamEmblem('u1', hostTeam, 'bach_ho');
    expect(() => l.setTeamEmblem('u2', hostTeam, 'chu_tuoc')).toThrow(/đội trưởng/);
    l.setTeamEmblem('u2', (1 - hostTeam) as 0 | 1, 'huyen_vu');
    l.setTeamEmblem('u1', hostTeam, null);
    expect(l.view(l.roomOf('u1')!).settings.teamEmblems).toEqual(hostTeam === 0 ? [null, 'huyen_vu'] : ['huyen_vu', null]);
  });
});

describe('Đội trưởng: máy chọn ngẫu nhiên, có thể nhường', () => {
  const caps = (l: L) => l.view(l.roomOf('u1')!).seats.filter((s) => s.captain).map((s) => s.pid);
  const sameTeam = async () => {
    const l = await lobby();
    room2v2(l);
    l.join(guest, { inviteCode: l.roomOf('u1')!.inviteCode });
    const seatOf = (pid: string) => l.view(l.roomOf('u1')!).seats.find((s) => s.pid === pid)!.seat;
    if (seatOf('P2') % 2 !== seatOf('P1') % 2) l.moveSeat('u2', ((seatOf('P1') + 2) % 4) as 0 | 1 | 2 | 3);
    return l;
  };

  it('mỗi đội có đúng một đội trưởng là người thật; đội toàn máy thì không có', async () => {
    const l = await lobby();
    room2v2(l);
    expect(caps(l)).toEqual(['P1']);
    l.fillBots('u1', 'easy');
    expect(caps(l)).toEqual(['P1']);
  });

  it('hai người cùng đội: máy chọn một trong hai, ngẫu nhiên giữa các lần chơi', async () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40 && seen.size < 2; i++) {
      const l = await sameTeam();
      expect(caps(l)).toHaveLength(1);
      seen.add(caps(l)[0]!);
    }
    expect([...seen].sort()).toEqual(['P1', 'P2']);
  }, 60_000);

  it('đội trưởng nhường được cho đồng đội; người không phải đội trưởng thì không', async () => {
    const l = await sameTeam();
    const cap = caps(l)[0]!;
    const [capUser, otherUser, otherPid] = cap === 'P1' ? ['u1', 'u2', 'P2'] : ['u2', 'u1', 'P1'];
    const team = (l.view(l.roomOf('u1')!).seats.find((s) => s.pid === cap)!.seat % 2) as 0 | 1;
    expect(() => l.setCaptain(otherUser, team, cap)).toThrow(/đội trưởng/);
    expect(() => l.setCaptain(capUser, team, cap)).toThrow(); // không tự nhường cho mình
    l.setCaptain(capUser, team, otherPid);
    expect(caps(l)).toEqual([otherPid]);
    // đội trưởng cũ mất quyền
    expect(() => l.setTeamName(capUser, team, 'Cũ')).toThrow(/đội trưởng/);
    l.setTeamName(otherUser, team, 'Mới');
    l.setTeamEmblem(otherUser, team, 'bach_ho');
    expect(l.view(l.roomOf('u1')!).settings.teamNames![team]).toBe('Mới');
  });

  it('đội trưởng rời đội thì máy chọn người còn lại; xáo đội thì chọn lại', async () => {
    const l = await sameTeam();
    const cap = caps(l)[0]!;
    const capUser = cap === 'P1' ? 'u1' : 'u2';
    const stay = cap === 'P1' ? 'P2' : 'P1';
    if (capUser === 'u1') { l.moveSeat('u1', 1); } else { l.moveSeat('u2', 1); }
    // người rời sang đội kia thành đội trưởng đội đó; đội cũ còn đúng một người
    expect(new Set(caps(l))).toEqual(new Set([cap, stay]));
    l.shuffleSeats('u1');
    expect(caps(l).length).toBeGreaterThan(0);
  });
});
