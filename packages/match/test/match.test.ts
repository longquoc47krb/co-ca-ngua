import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { replay, ENGINE_VERSION, type Seat } from '@ccn/engine';
import { MatchController, type MatchOptions, type MatchResult, type MatchSeat } from '../src';

const seat = (s: Seat, kind: 'human' | 'bot'): MatchSeat => ({
  seat: s, kind, level: 'medium', name: `p${s}`, userId: kind === 'human' ? `u${s}` : undefined,
  status: kind === 'bot' ? 'bot' : 'online', timeouts: 0, lastSeq: 0,
});

function make(seats: MatchSeat[], extra: Partial<MatchOptions> = {}) {
  const events: [string, any][] = [];
  let result: MatchResult | null = null;
  const m = new MatchController({
    id: 'm', seats, preset: 'nhanh', stopOnFirstWinner: false, seed: 'ab'.repeat(32), seedHash: '', botSeed: 1,
    emit: (e, p) => events.push([e, p]), onEnd: (r) => { result = r; }, turnTimer: false, timeLimit: false, ...extra,
  });
  return { m, events, result: () => result };
}

describe('MatchController', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('trận toàn bot tự chạy đến hết và phát lại được', async () => {
    const { m, result } = make([seat(0, 'bot'), seat(2, 'bot')]);
    m.start();
    await vi.runAllTimersAsync();
    const r = result()!;
    expect(r.state.status).toBe('finished');
    const again = replay({ engineVersion: ENGINE_VERSION, seed: r.seed, config: r.config, seats: [0, 2], mapId: r.state.mapId, actions: r.actions });
    expect(again.ranking).toEqual(r.ranking);
  });

  it('tắt đồng hồ lượt thì chờ người chơi vô thời hạn', async () => {
    const { m } = make([seat(0, 'human'), seat(2, 'human')]);
    m.start();
    await vi.advanceTimersByTimeAsync(3_600_000);
    expect(m.actions).toHaveLength(0);
    expect(m.deadline).toBeNull();
    const who = m.state.turn.seat;
    expect(m.humanAction(`u${who}`, 1, m.state.version, { type: 'roll' }).ok).toBe(true);
  });

  it('người này không tung hộ người kia', () => {
    const { m } = make([seat(0, 'human'), seat(2, 'human')]);
    const other = m.state.turn.seat === 0 ? 2 : 0;
    expect(m.humanAction(`u${other}`, 1, undefined, { type: 'roll' })).toMatchObject({ ok: false, code: 'NOT_YOUR_TURN' });
  });

  it('pause dừng bot và giữ nguyên thời gian trận còn lại', async () => {
    const { m, result } = make([seat(0, 'human'), seat(2, 'human')], { timeLimit: true });
    m.start();
    await vi.advanceTimersByTimeAsync(600_000);
    m.pause();
    await vi.advanceTimersByTimeAsync(3_600_000);
    expect(result()).toBeNull();
    m.resume();
    await vi.advanceTimersByTimeAsync(299_000);
    expect(result()).toBeNull();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(result()!.reason).toBe('time');
  });

  it('trận bot có nhân vật chạy hết và có dùng kỹ năng', async () => {
    const { m, result } = make([{ ...seat(0, 'bot'), character: 'c02' }, { ...seat(2, 'bot'), character: 'c04' }]);
    m.start();
    await vi.runAllTimersAsync();
    expect(result()!.state.status).toBe('finished');
    expect(m.log.some((e) => e.type === 'skill_used')).toBe(true);
  });

  it('bộ chọn nước bất đồng bộ: dùng kết quả, lỗi thì dùng bot thường', async () => {
    let calls = 0;
    const { m, result } = make([seat(0, 'bot'), seat(2, 'bot')], {
      chooseBotAction: async (state) => { if (++calls % 2) throw new Error('worker chết'); return { type: 'move', pieceId: state.turn.legal[0] }; },
    });
    m.start();
    await vi.runAllTimersAsync();
    expect(calls).toBeGreaterThan(2);
    expect(result()!.state.status).toBe('finished');
  });
});
