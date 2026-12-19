import { describe, expect, it } from 'vitest';
import { apply, chooseMove, createMatch, makeRng, movesFor, RULE_PRESETS, seedState, type MatchState, type Seat } from '../src';

const at = (progs: Record<number, number>, seat: Seat, dice: number): MatchState => {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS.nhanh, seed: 1 });
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  const roll = { dice: [dice], natural: [dice] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
  return s;
};

describe('bot Khó', () => {
  it('đá được thì đá', () => {
    // ghế 1 có quân 4 (prog 1) ở ô 13 của ghế 0, ngay trước mặt quân 0 (prog 9); ô ra quân (prog 0) thì không đá được
    const s = at({ 0: 9, 1: 30, 4: 1 }, 0, 4);
    expect(chooseMove(s, 'hard', makeRng(1)).pieceId).toBe(0);
  });

  it('cùng quãng đường thì tránh đứng trước mũi quân đối thủ', () => {
    // quân 0 đi 4 ô sẽ vào tầm đá của quân 4 (đang ở ô 12); quân 1 đã đi qua xa
    const s = at({ 0: 11, 1: 30, 4: 0 }, 0, 4);
    expect(chooseMove(s, 'hard', makeRng(1)).pieceId).toBe(1);
  });

  it('không nhìn trộm trạng thái xúc xắc', () => {
    let s = createMatch({ seats: [0, 1, 2, 3], config: RULE_PRESETS['chuan-viet'], seed: 5 });
    const rng = makeRng(9);
    for (let i = 0; i < 300; i++) {
      if (s.turn.phase === 'MOVE') {
        const other = { ...s, rng: seedState(123456) };
        expect(chooseMove(other, 'hard', rng)).toEqual(chooseMove(s, 'hard', rng));
      }
      s = apply(s, s.turn.phase === 'ROLL' ? { type: 'roll' } : chooseMove(s, 'easy', rng)).state;
    }
  });
});
