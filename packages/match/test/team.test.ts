import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Seat } from '@ccn/engine';
import { MatchController, type MatchOptions, type MatchResult, type MatchSeat } from '../src';

const seat = (s: Seat, kind: 'human' | 'bot'): MatchSeat => ({
  seat: s, kind, level: 'medium', name: `p${s}`, userId: kind === 'human' ? `u${s}` : undefined,
  status: kind === 'bot' ? 'bot' : 'online', timeouts: 0, lastSeq: 0,
});
function make(seats: MatchSeat[], extra: Partial<MatchOptions> = {}) {
  const events: [string, any][] = [];
  let result: MatchResult | null = null;
  const m = new MatchController({
    id: 'm', seats, preset: 'chuan-viet', stopOnFirstWinner: false, teams: true, seed: 'ab'.repeat(32), seedHash: '', botSeed: 3,
    emit: (e, p) => events.push([e, p]), onEnd: (r) => { result = r; }, turnTimer: false, timeLimit: false, graceMs: 5_000, ...extra,
  });
  return { m, events, result: () => result };
}

describe('2v2 qua MatchController: nối lại và máy giữ chỗ', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('đủ bốn ghế máy: chạy hết trận, có đội thắng, meta mang tên và danh tính đội', async () => {
    const { m, result } = make([0, 1, 2, 3].map((s) => seat(s as Seat, 'bot')), { teamNames: ['Sói', null], teamEmblems: ['huyen_vu', null] });
    expect(m.meta().teamNames).toEqual(['Sói', null]);
    expect(m.meta().teamEmblems).toEqual(['huyen_vu', null]);
    m.start();
    await vi.runAllTimersAsync();
    expect(result()!.state.status).toBe('finished');
    expect([0, 1]).toContain(result()!.state.winnerTeam);
  });

  it('không phải 2v2 thì meta không mang tên/biểu tượng đội', () => {
    const { m } = make([seat(0, 'bot'), seat(2, 'bot')], { teams: false, teamNames: ['x', 'y'], teamEmblems: ['bach_ho', null] });
    expect(m.meta().teamNames).toBeUndefined();
    expect(m.meta().teamEmblems).toBeUndefined();
  });

  it('mất kết nối quá hạn: máy giữ chỗ chơi tiếp, đội không bị loại, trận vẫn kết thúc bình thường', async () => {
    const { m, result, events } = make([seat(0, 'human'), seat(1, 'bot'), seat(2, 'bot'), seat(3, 'bot')]);
    m.start();
    m.setOnline('u0', false);
    expect(events.some(([e, p]) => e === 'player:connection' && p.seat === 0 && p.status === 'offline')).toBe(true);
    await vi.runAllTimersAsync();
    expect(result()!.state.status).toBe('finished');
    expect(m.log.some((e) => e.type === 'forfeit' as never)).toBe(false);
    expect(events.some(([e, p]) => e === 'player:connection' && p.seat === 0 && p.status === 'bot')).toBe(true);
    // ghế 0 thật sự đã đi quân (do máy) và đội vẫn đủ 4 quân của mỗi người
    expect(result()!.state.pieces.filter((p) => p.seat === 0)).toHaveLength(4);
  });

  it('nối lại trước hạn: trở về online, hết đếm ngược', () => {
    const { m, events } = make([seat(0, 'human'), seat(1, 'bot'), seat(2, 'bot'), seat(3, 'bot')]);
    m.start();
    m.setOnline('u0', false);
    m.setOnline('u0', true);
    const last = [...events].reverse().find(([e, p]) => e === 'player:connection' && p.seat === 0)![1];
    expect(last.status).toBe('online');
    expect(last.graceUntil).toBeUndefined();
  });

  it('cả hai đồng đội cùng rớt mạng: hai máy chơi thay, trận vẫn kết thúc', async () => {
    const { m, result } = make([seat(0, 'human'), seat(1, 'bot'), seat(2, 'human'), seat(3, 'bot')]);
    m.start();
    m.setOnline('u0', false);
    m.setOnline('u2', false);
    await vi.runAllTimersAsync();
    expect(result()!.state.status).toBe('finished');
  });
});
