import { describe, expect, it } from 'vitest';
import { apply, createMatch, ruleConfig, type RulePreset, type Seat } from '../src';

/** Tỉ lệ người chơi ra quân ngay ở lần tung đầu tiên của mình. */
function rate(dice: 1 | 2, boost: number | undefined, trials = 300) {
  let hit = 0;
  for (let i = 0; i < trials; i++) {
    const config = { ...ruleConfig('chuan-viet' as RulePreset, 2), dice, openingBoostPct: boost };
    const s = createMatch({ seats: [0, 1], config, seed: i + 1 });
    const seat = s.turn.seat as Seat;
    const t = apply(s, { type: 'roll', seat } as any);
    if (t.state.turn.moves.some((m) => t.state.pieces.find((p) => p.id === m.pieceId)?.prog === -1)) hit++;
  }
  return hit / trials;
}

describe('mở màn công bằng', () => {
  it('1 xúc xắc: lần tung đầu dễ ra 1 hoặc 6 hơn hẳn', () => {
    expect(rate(1, 65)).toBeGreaterThan(rate(1, 0) + 0.3);
  });
  it('2 xúc xắc: lần tung đầu dễ ra đôi hoặc cặp 1-6', () => {
    expect(rate(2, 65)).toBeGreaterThan(rate(2, 0) + 0.3);
  });
  it('tái hiện được: cùng seed cho cùng kết quả', () => {
    const a = rate(1, 65, 20), b = rate(1, 65, 20);
    expect(a).toBe(b);
  });
});
