import { describe, expect, it } from 'vitest';
import {
  apply, chooseAction, createMatch, getMap, makeRng, movesFor, replay, ruleConfig, seedState, tileIndex, ENGINE_VERSION,
  type Action, type MatchState, type RulePreset, type Seat,
} from '../src';

const fresh = (preset: RulePreset = 'chuan-viet'): MatchState => {
  const s = createMatch({ seats: [0, 1], config: ruleConfig(preset, 2), seed: 3 });
  s.turn.seat = 0;
  return s;
};
const extra = (a: number, b: number) => a === b || (Math.min(a, b) === 1 && Math.max(a, b) === 6);
function setRoll(s: MatchState, a: number, b: number) {
  const roll = { dice: [a, b], natural: [a, b] };
  const moves = movesFor(s, 0, roll);
  s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, moves, chain: extra(a, b) ? 1 : 0, legal: [...new Set(moves.map((m) => m.pieceId))] };
}

describe('2 xúc xắc', () => {
  it('bàn 56 ô: cửa chuồng cách ô xuất quân 55 bước', () => {
    const s = fresh();
    const map = getMap(s.mapId);
    expect(map.tiles).toHaveLength(56);
    for (const seat of [0, 1, 2, 3] as Seat[]) expect(tileIndex(map, seat, 55)).toBe(map.tiles.findIndex((t) => t.id === map.players[seat].gate));
  });

  it('ra quân bằng đôi hoặc 1-6, tốn cả hai viên; cả hai đều được thêm lượt', () => {
    for (const [a, b, spawn] of [[3, 3, true], [1, 6, true], [6, 1, true], [1, 5, false], [6, 5, false]] as const) {
      const s = fresh();
      setRoll(s, a, b);
      expect(s.turn.moves.length > 0).toBe(spawn);
      if (!spawn) continue;
      expect(s.turn.moves.every((m) => m.die === undefined)).toBe(true);
      const r = apply(s, { type: 'move', pieceId: 0 });
      expect(r.state.pieces[0].prog).toBe(0);
      expect(r.state.turn.seat).toBe(0);
    }
  });

  it('tung thật: chỉ đôi hoặc cặp 1–6 mới vào chuỗi thêm lượt', () => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed < 300; seed++) {
      const s = fresh();
      s.rng = seedState(seed);
      const rolled = apply(s, { type: 'roll' }).events.find((e) => e.type === 'rolled');
      if (rolled?.type !== 'rolled') continue;
      const [a, b] = rolled.values;
      expect(rolled.chain).toBe(extra(a, b) ? 1 : 0);
      if (a !== b) seen.add(extra(a, b));
    }
    expect([...seen].sort()).toEqual([false, true]);
  });

  it('đi tách từng viên, hoặc cộng tổng', () => {
    const s = fresh();
    s.pieces[0].prog = 10;
    setRoll(s, 3, 5);
    expect(s.turn.moves).toEqual([{ pieceId: 0, die: 0 }, { pieceId: 0, die: 1 }, { pieceId: 0 }]);
    expect(apply(s, { type: 'move', pieceId: 0 }).state.pieces[0].prog).toBe(18);
    const first = apply(s, { type: 'move', pieceId: 0, die: 1 }).state;
    expect(first.turn).toMatchObject({ seat: 0, phase: 'MOVE', dice: [3] });
    const second = apply(first, { type: 'move', pieceId: 0 }).state;
    expect(second.pieces[0].prog).toBe(18);
    expect(second.turn.seat).toBe(1);
  });

  it('điểm dừng giữa đường đá được quân đối thủ', () => {
    const s = fresh();
    const map = getMap(s.mapId);
    s.pieces[0].prog = 10;
    s.pieces[4].prog = (tileIndex(map, 0, 13) - tileIndex(map, 1, 0) + 56) % 56;
    setRoll(s, 3, 5);
    expect(apply(s, { type: 'move', pieceId: 0, die: 0 }).state.pieces[4].prog).toBe(-1);
    expect(apply(s, { type: 'move', pieceId: 0 }).state.pieces[4].prog).toBeGreaterThanOrEqual(0);
  });

  it('lên chuồng dùng được cả tổng lẫn từng viên ở cả hai chế độ (Owner chốt 18/12/2026)', () => {
    for (const preset of ['chuan-viet', 'nhanh'] as const) {
      const s = fresh(preset);
      s.pieces[0].prog = 55;
      setRoll(s, 2, 3);
      expect(s.turn.moves).toHaveLength(3); // tổng, viên 2, viên 3
      s.pieces[0].prog = 57; // bậc 2: cần tổng 3 hoặc một viên 3
      setRoll(s, 3, 1);
      expect(s.turn.moves.length).toBeGreaterThan(0);
      s.pieces[0].prog = 58; // bậc 3: vượt quá thì không đi được
      setRoll(s, 6, 5);
      expect(s.turn.moves).toEqual([]);
    }
  });

  it('chỉ dùng được một số thì đi số đó rồi bỏ số còn lại', () => {
    const s = fresh();
    s.pieces[0].prog = 57; // bậc 2: chỉ viên 3 leo được lên bậc 3
    setRoll(s, 3, 5);
    expect(s.turn.moves).toEqual([{ pieceId: 0, die: 0 }]);
    const r = apply(s, { type: 'move', pieceId: 0, die: 0 });
    expect(r.state.pieces[0].prog).toBe(58);
  });

  it('ra đôi ba lần liên tiếp thì mất lượt', () => {
    const s = fresh();
    s.turn.chain = 2;
    for (let seed = 1; seed < 500; seed++) {
      s.rng = seedState(seed);
      const res = apply(s, { type: 'roll' });
      const rolled = res.events.find((e) => e.type === 'rolled') as { values: number[] };
      if (rolled.values[0] !== rolled.values[1]) continue;
      // lần thứ 3 vẫn được đi; không có nước đi hoặc không đá được thì mất lượt
      expect(res.state.turn.seat).toBe(0);
      let st = res.state, evs = res.events;
      for (let k = 0; k < 4 && st.turn.seat === 0 && !evs.some((e) => e.type === 'triple_extra'); k++) {
        const mv = st.turn.moves[0];
        const nx = mv ? apply(st, { type: 'move', pieceId: mv.pieceId, die: mv.die }) : apply(st, { type: 'pass' });
        st = nx.state; evs = nx.events;
      }
      expect(evs.map((e) => e.type)).toContain('triple_extra');
      expect(st.turn.seat).toBe(1);
      return;
    }
    throw new Error('không tìm thấy seed ra đôi');
  });

  it('trận bot có nhân vật và vật phẩm chạy hết và phát lại đúng', () => {
    const characters = { 0: 'c01', 1: 'c02', 2: 'c03', 3: 'c04' } as const;
    const seats: Seat[] = [0, 1, 2, 3];
    for (const preset of ['chuan-viet', 'nhanh'] as const) {
      const config = ruleConfig(preset, 2);
      let s = createMatch({ seats, config, seed: 11, characters, items: true });
      const rng = makeRng(2);
      const actions: { action: Action }[] = [];
      for (let i = 0; s.status === 'playing' && i < 30_000; i++) {
        const action = chooseAction(s, 'medium', rng);
        actions.push({ action });
        s = apply(s, action).state;
      }
      expect(s.status).toBe('finished');
      expect(replay({ engineVersion: ENGINE_VERSION, seed: 11, config, seats, mapId: s.mapId, characters, items: true, actions })).toEqual(s);
    }
  });
});
