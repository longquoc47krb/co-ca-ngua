import { newDb } from 'pg-mem';
import type { Seat } from '@ccn/engine';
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
const me = { userId: 'u1', pid: 'P1', name: 'Người một' };
const botSeat = (l: InstanceType<typeof Lobby>) => l.view(l.roomOf('u1')!).seats.find((s) => s.kind === 'bot')!.seat as Seat;
const seatOf = (l: InstanceType<typeof Lobby>, seat: number) => l.view(l.roomOf('u1')!).seats[seat] as { color?: string };

describe('room:color — màu quân cá nhân', () => {
  it('lưu HEX đã chuẩn hóa, null về mặc định, mã sai bị từ chối', async () => {
    const l = await lobby();
    l.create(me, { rulePreset: 'nhanh', maxPlayers: 2 });
    l.setColor('u1', '#ABC');
    expect(seatOf(l, 0).color).toBe('#aabbcc');
    l.setColor('u1', '38BDF8');
    expect(seatOf(l, 0).color).toBe('#38bdf8');
    expect(() => l.setColor('u1', 'đỏ')).toThrow();
    expect(() => l.setColor('u1', '<script>')).toThrow();
    expect(seatOf(l, 0).color).toBe('#38bdf8');
    l.setColor('u1', null);
    expect(seatOf(l, 0).color).toBeUndefined();
  });
  it('không cấm trùng màu, kể cả trùng màu phe', async () => {
    const l = await lobby();
    l.create(me, { rulePreset: 'nhanh', maxPlayers: 2 });
    l.addBot('u1', 'easy');
    l.setColor('u1', '#fb7185');
    l.setColor('u1', '#fb7185', botSeat(l));
    expect(seatOf(l, botSeat(l)).color).toBe('#fb7185');
  });
  it('chỉ chủ phòng đặt màu cho ghế máy; ghế người không đặt hộ được', async () => {
    const l = await lobby();
    l.create(me, { rulePreset: 'nhanh', maxPlayers: 2 });
    l.addBot('u1', 'easy');
    expect(() => l.setColor('u1', '#112233', 0)).toThrow();
  });
  it('trận bắt đầu thì khóa và màu có trong thông tin trận', async () => {
    const l = await lobby();
    const room = l.create(me, { rulePreset: 'nhanh', maxPlayers: 2 });
    l.addBot('u1', 'easy');
    l.setColor('u1', '#e0453a');
    l.setColor('u1', '#22aa55', botSeat(l));
    l.requestStart('u1');
    expect(() => l.setColor('u1', '#000000')).toThrow();
    const meta = room.match!.meta();
    expect(meta.seats.find((s) => s.seat === 0)!.color).toBe('#e0453a');
    expect(meta.seats.find((s) => s.seat !== 0)!.color).toBe('#22aa55');
    l.shutdown();
  });
});
