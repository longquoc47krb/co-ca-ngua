import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, movesFor, ruleConfig, tileIndex, type MatchState } from '../src';

/** Ghế 0 có quân ở ô 10, quân đối thủ đứng cách `gap` ô phía trước. */
function setup(dice: number[], gap: number): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', dice.length as 1 | 2), seed: 3 });
  const map = getMap(s.mapId);
  s.pieces[0].prog = 10;
  s.pieces[4].prog = (tileIndex(map, 0, 10 + gap) - tileIndex(map, 1, 0) + map.loopLength) % map.loopLength;
  const roll = { dice, natural: dice };
  s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, chain: 0, moves: movesFor(s, 0, roll), legal: [0] };
  return s;
}

describe('đá quân được quay tiếp', () => {
  it('1 xúc xắc: số thường vẫn được tung tiếp sau khi đá', () => {
    const r = apply(setup([3], 3), { type: 'move', pieceId: 0 });
    expect(r.events.map((e) => e.type)).toEqual(expect.arrayContaining(['captured', 'extra_turn']));
    expect(r.state.turn).toMatchObject({ seat: 0, phase: 'ROLL', chain: 0 });
  });

  it('không đá thì sang người sau', () => {
    expect(apply(setup([3], 20), { type: 'move', pieceId: 0 }).state.turn.seat).toBe(1);
  });

  it('2 xúc xắc: đá bằng viên đầu thì đi nốt viên sau rồi mới tung tiếp', () => {
    const first = apply(setup([3, 5], 3), { type: 'move', pieceId: 0, die: 0 }).state;
    expect(first.turn).toMatchObject({ seat: 0, phase: 'MOVE', dice: [5] });
    const second = apply(first, { type: 'move', pieceId: 0 }).state;
    expect(second.turn).toMatchObject({ seat: 0, phase: 'ROLL' });
  });
});
