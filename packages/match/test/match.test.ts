import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { replay, ENGINE_VERSION, RULE_PRESETS, type Seat } from '@ccn/engine';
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

/** Không chế độ nào còn giới hạn thời gian; bật tạm để vẫn thử đồng hồ trận của controller. */
function withTimeLimit() {
  const before = RULE_PRESETS.nhanh.maxMatchSeconds;
  RULE_PRESETS.nhanh.maxMatchSeconds = 900;
  onTestFinished(() => { RULE_PRESETS.nhanh.maxMatchSeconds = before; });
}

describe('MatchController', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('cổng chuồng đã mở có trong dữ liệu gửi lại khi kết nối lại; trận mới thì mọi cổng khóa', () => {
    const { m } = make([seat(0, 'human'), seat(2, 'human')], { sandbox: true });
    expect(m.turnInfo(0).gates).toEqual([]);
    m.sandboxEdit((st) => { st.gates = { 2: { pieceId: 8, turn: 3 } }; });
    for (const viewer of [0, 2, 'spectator'] as const) expect(m.turnInfo(viewer).gates).toEqual([2]);
    expect(make([seat(0, 'human'), seat(2, 'human')]).m.turnInfo().gates).toEqual([]);
  });

  it('dữ liệu lượt có điểm xếp hạng và người dẫn đầu (công khai cho mọi người xem)', () => {
    const { m } = make([seat(0, 'human'), seat(2, 'human')], { sandbox: true });
    for (const viewer of [0, 2, 'spectator'] as const) expect(m.turnInfo(viewer).leader).toBeNull(); // chưa ai hơn đủ cách biệt
    m.sandboxEdit((st) => { st.pieces[0].prog = 30; st.stats[0].captures = 2; });
    for (const viewer of [0, 2, 'spectator'] as const) {
      const t = m.turnInfo(viewer);
      expect(t.leader).toBe(0);
      expect(t.standings![0]).toBeGreaterThan(t.standings![2]);
    }
  });

  it('trận toàn bot tự chạy đến hết và phát lại được', async () => {
    const { m, result } = make([seat(0, 'bot'), seat(2, 'bot')]);
    m.start();
    await vi.runAllTimersAsync();
    const r = result()!;
    expect(r.state.status).toBe('finished');
    const again = replay({ engineVersion: ENGINE_VERSION, seed: r.seed, config: r.config, seats: [0, 2], mapId: r.state.mapId, actions: r.actions });
    expect(again.ranking).toEqual(r.ranking);
  });

  it('bot chọn hành động bị từ chối thì đi nước an toàn, trận không đứng', async () => {
    const { m, result } = make([seat(0, 'bot'), seat(2, 'bot')], { chooseBotAction: async () => ({ type: 'use_skill', target: 99 }) as never });
    m.start();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(m.actions.length).toBeGreaterThan(5);
    expect(result()).toBeNull(); // chưa kết thúc nhưng đã đi được nhiều nước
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
    withTimeLimit();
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
      chooseBotAction: async (state) => { if (++calls % 2) throw new Error('worker chết'); return { type: 'move', ...state.turn.moves[0] }; },
    });
    m.start();
    await vi.runAllTimersAsync();
    expect(calls).toBeGreaterThan(2);
    expect(result()!.state.status).toBe('finished');
  });
});

// seed cho ra một trận có bot đặt bẫy
const TRAP_SEED = 'cd'.repeat(32); // seed có đặt bẫy; đổi quy tắc sinh hộp thì tìm lại

describe('thông tin ẩn', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('mỗi người chỉ nhận dữ liệu của mình; bản phát chung không lộ gì', async () => {
    const sent: { event: string; shared: unknown; per?: (v: Seat | 'spectator') => unknown }[] = [];
    const { m, result } = make([seat(0, 'bot'), seat(2, 'bot')], { preset: 'chuan-viet', items: true, seed: TRAP_SEED, emit: (event, shared, per) => sent.push({ event, shared, per }) });
    m.start();
    await vi.runAllTimersAsync();
    expect(result()!.state.status).toBe('finished');
    // phải có ít nhất một bẫy được đặt trong trận này để phép thử có nghĩa
    const traps = m.log.filter((e) => e.type === 'trap_placed');
    expect(traps.length).toBeGreaterThan(0);
    const hidden = new Set(traps.map((e) => e.seq));
    for (const { event, shared, per } of sent) {
      expect(per).toBeDefined();
      for (const [viewer, payload] of [['spectator', shared], [0, per!(0)], [2, per!(2)]] as const) {
        const p = payload as any;
        if (event === 'game:turn') {
          for (const t of p.traps) expect(t.owner).toBe(viewer);
          if (viewer === 'spectator') expect(p.items).toEqual([]);
        }
        if (event === 'game:events') {
          for (const e of p.events) if (hidden.has(e.seq) && e.type === 'trap_placed') expect(e.seat).toBe(viewer);
        }
      }
    }
  });

  it('trận không vật phẩm vẫn phát một bản chung cho cả phòng', () => {
    const pers: unknown[] = [];
    const { m } = make([seat(0, 'human'), seat(2, 'human')], { emit: (_e, _p, per) => pers.push(per) });
    m.start();
    expect(pers.length).toBeGreaterThan(0);
    expect(pers.every((p) => p === undefined)).toBe(true);
  });
});

describe('MatchController: khôi phục (T505)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('dựng lại từ seed và hành động ra đúng trạng thái, rồi chơi tiếp đến hết', async () => {
    let progress = 0;
    const a = make([seat(0, 'bot'), seat(2, 'bot')], { onProgress: () => { progress++; } });
    a.m.start();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(a.m.actions.length).toBeGreaterThan(20);
    expect(progress).toBe(a.m.actions.length);
    a.m.destroy();

    const saved = JSON.parse(JSON.stringify({ actions: a.m.actions, limitLeftMs: a.m.limitLeftMs() }));
    const b = make([seat(0, 'bot'), seat(2, 'bot')], { restore: saved, botSeed: a.m.botSeed });
    expect(b.m.state).toEqual(a.m.state);
    expect(b.m.actions).toEqual(a.m.actions);
    expect(b.m.log.length).toBe(a.m.log.length);
    b.m.restart();
    await vi.runAllTimersAsync();
    expect(b.result()!.state.status).toBe('finished');
    // phần đầu của bản ghi cuối cùng khớp với phần đã lưu
    expect(b.result()!.actions.slice(0, saved.actions.length)).toEqual(saved.actions);
  });

  it('nhớ phần thời gian trận còn lại', async () => {
    withTimeLimit();
    const a = make([seat(0, 'human'), seat(2, 'human')], { timeLimit: true });
    a.m.start();
    await vi.advanceTimersByTimeAsync(100_000);
    const left = a.m.limitLeftMs()!;
    expect(left).toBeGreaterThan(799_000);
    expect(left).toBeLessThan(800_001);
    a.m.destroy();
    const b = make([seat(0, 'human'), seat(2, 'human')], { timeLimit: true, restore: { actions: [], limitLeftMs: left } });
    expect(b.m.limitLeftMs()).toBeLessThanOrEqual(left);
    await vi.advanceTimersByTimeAsync(left + 1_000);
    expect(b.result()!.reason).toBeDefined();
  });

  it('bản ghi của trận đã xong thì không chạy lại', async () => {
    const a = make([seat(0, 'bot'), seat(2, 'bot')]);
    a.m.start();
    await vi.runAllTimersAsync();
    const r = a.result()!;
    const b = make([seat(0, 'bot'), seat(2, 'bot')], { restore: { actions: r.actions }, botSeed: a.m.botSeed });
    expect(b.m.ended).toBe(true);
    b.m.restart();
    await vi.runAllTimersAsync();
    expect(b.result()).toBeNull();
  });

  it('chế độ thử nghiệm: chỉ khi bật mới sửa được trạng thái và phát lại lượt', () => {
    const off = make([seat(0, 'human'), seat(1, 'human')], { items: true });
    off.m.start();
    expect(() => off.m.sandboxEdit((st) => { st.energy[0] = 99; })).toThrow();
    const on = make([seat(0, 'human'), seat(1, 'human')], { items: true, sandbox: true });
    on.m.start();
    const before = on.events.length;
    on.m.sandboxEdit((st) => { st.energy[0] = 77; st.inventory[0].push('item.phu_khien_men'); });
    expect(on.m.state.energy[0]).toBe(77);
    const turns = on.events.slice(before).filter(([e]) => e === 'game:turn');
    expect(turns.length).toBeGreaterThan(0);
    expect(turns[turns.length - 1][1].energy[0]).toBe(77);
  });

  it('sandbox ép xúc xắc: lần tới rồi trở lại ngẫu nhiên', () => {
    const on = make([seat(0, 'human'), seat(1, 'human')], { items: true, sandbox: true });
    on.m.start();
    const s0 = on.m.state;
    const who = s0.turn.seat;
    on.m.sandboxEdit((st) => { st.forcedDice = { seat: who, values: [6], sticky: false }; });
    expect(on.m.humanAction(`u${who}`, 1, s0.version, { type: 'roll' }).ok).toBe(true);
    expect(on.m.state.turn.dice?.[0]).toBe(6);
    expect(on.m.state.forcedDice ?? null).toBeNull();
  });
});
