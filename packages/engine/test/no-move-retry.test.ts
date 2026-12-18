import { describe, expect, it } from 'vitest';
import { apply, createMatch, ruleConfig, type MatchState } from '../src';

/** Không thể ra quân: tung 6 (mặt thêm lượt) hay 1 đều không có nước đi. */
function stuck(seed: number, dice: 1 | 2 = 1): MatchState {
  const cfg = { ...ruleConfig('chuan-viet', dice), spawnRolls: [], spawnPairs: [], openingBoostPct: 0, extraRolls: [1, 6] };
  const s = createMatch({ seats: [0, 1], config: cfg, seed, characters: { 0: 'c01', 1: 'c02' }, items: false });
  s.cooldowns = { 0: 9, 1: 9 };
  return s;
}

describe('tung mặt đặc biệt mà không có nước đi', () => {
  it('ra 1 hoặc 6 (1 xúc xắc) không đi được thì được tung tiếp, ra liên tiếp 3 lần mới mất lượt', () => {
    let sawRetry = false, sawLoss = false;
    for (let seed = 1; seed <= 400 && !(sawRetry && sawLoss); seed++) {
      let s = stuck(seed);
      const seat = s.turn.seat;
      let specials = 0;
      for (let i = 0; i < 6; i++) {
        const r = apply(s, { type: 'roll' });
        const v = (r.events.find((e) => e.type === 'rolled') as any).values[0];
        const special = v === 1 || v === 6;
        const passed = r.state.turn.seat !== seat;
        if (!special) { expect(passed).toBe(true); break; }
        specials++;
        if (specials < 3) { expect(passed).toBe(false); expect(r.events.some((e) => e.type === 'extra_turn')).toBe(true); expect(r.state.turn.phase).toBe('ROLL'); sawRetry = true; s = r.state; }
        else { expect(passed).toBe(true); sawLoss = true; break; }
      }
    }
    expect(sawRetry).toBe(true);
    expect(sawLoss).toBe(true);
  });

  it('mặt thường không đi được thì mất lượt như cũ', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const s = stuck(seed);
      const r = apply(s, { type: 'roll' });
      const v = (r.events.find((e) => e.type === 'rolled') as any).values[0];
      if (v !== 1 && v !== 6) { expect(r.state.turn.seat).not.toBe(s.turn.seat); return; }
    }
  });

  it('2 xúc xắc: đôi hoặc cặp 1-6 không đi được cũng được tung tiếp', () => {
    let seen = 0;
    for (let seed = 1; seed <= 300 && seen < 3; seed++) {
      const s = stuck(seed, 2);
      const r = apply(s, { type: 'roll' });
      const [a, b] = (r.events.find((e) => e.type === 'rolled') as any).values as number[];
      const special = a === b || (Math.min(a, b) === 1 && Math.max(a, b) === 6);
      expect(r.state.turn.seat === s.turn.seat).toBe(special);
      if (special) seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });
});
