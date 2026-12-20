import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, movesFor, RULE_PRESETS, targetFor, type MatchState } from '../src';

const L = getMap('san-dinh').loopLength;
const GATE = L - 1;
const match = (): MatchState => {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1 });
  s.turn.seat = 0;
  return s;
};
const go = (s: MatchState, id: number, d: number) => targetFor(s, s.pieces[id], { dice: [d], natural: [d] });

describe('giai đoạn cuối: bỏ luật đúng số', () => {
  it('bật khi quân đầu tiên lên bậc 6', () => {
    const s = match();
    s.pieces[0].prog = GATE;
    const r = { dice: [6], natural: [6] };
    const moves = movesFor(s, 0, r);
    s.turn = { ...s.turn, phase: 'MOVE', ...r, chain: 0, moves, legal: moves.map((m) => m.pieceId) };
    const out = apply(s, { type: 'move', pieceId: 0 });
    expect(out.state.finalPhase).toBe(true);
    expect(out.events.map((e) => e.type)).toContain('final_phase');
  });
  it('trước đó phải đúng số; sau đó đi thẳng qua cửa', () => {
    const s = match();
    s.pieces[0].prog = GATE - 1;
    expect(go(s, 0, 5)).toBeNull();
    s.finalPhase = true;
    expect(go(s, 0, 5)).toBe(GATE + 4); // 1 ô tới cửa, 4 bước lên bậc 4
  });
  it('số dư dừng ở bậc trống cao nhất; leo bậc tự do', () => {
    const s = match();
    s.finalPhase = true;
    s.pieces[1].prog = GATE + 6;
    s.pieces[0].prog = GATE - 1;
    expect(go(s, 0, 6)).toBe(GATE + 5); // bậc 6 đã có quân
    s.pieces[0].prog = GATE + 2;
    expect(go(s, 0, 3)).toBe(GATE + 5);
    s.pieces[0].prog = GATE + 5;
    expect(go(s, 0, 2)).toBeNull(); // không còn bậc trống phía trên
  });
});
