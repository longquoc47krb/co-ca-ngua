import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, movesFor, RULE_PRESETS, tileIndex, type MatchState } from '../src';

const MAP = getMap('san-dinh');
const at = (seat: 0 | 1, tile: number) => (tile - MAP.players[seat].spawnIndex + MAP.loopLength) % MAP.loopLength;

function setup(c0: string): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: c0, 1: 'c01' } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
  s.energy = { 0: 50, 1: 50, 2: 50, 3: 50 };
  s.turn.seat = 0;
  return s;
}

describe('kỹ năng rút năng lượng', () => {
  it('Băng hút ít dần theo khoảng cách', () => {
    const s = setup('c06');
    s.pieces[0].prog = 3; // ô 10
    s.pieces[4].prog = at(1, 15); // cách 5
    s.pieces[5].prog = at(1, 20); // cách 10
    const r = apply(s, { type: 'use_skill', target: 0 }).state;
    expect(r.energy[1]).toBe(50 - 6 - 4);
    expect(r.energy[0]).toBe(50 - 30 + 6 + 4);
  });
  it('Mộc hút khi quân đối thủ dừng trong vùng rễ', () => {
    const s = setup('c05');
    const tile = 20;
    s.zones = [{ tiles: [tile], owner: 0, cost: 2, turns: 2, drain: 5 }];
    s.pieces[4].prog = at(1, tile) - 1;
    const roll = { dice: [2], natural: [2] };
    const moves = movesFor(s, 1, roll);
    s.turn = { ...s.turn, seat: 1, phase: 'MOVE', ...roll, chain: 0, moves, legal: moves.map((m) => m.pieceId) };
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(tileIndex(MAP, 1, r.state.pieces[4].prog)).toBe(tile);
    expect(r.events.filter((e) => e.type === 'energy' && e.reason === 'stolen')).toMatchObject([{ seat: 1, amount: -5 }]);
  });
  it('Lôi làm chủ quân trúng sét tiêu hao 10', () => {
    const s = setup('c04');
    s.pieces[0].prog = 3;
    s.pieces[4].prog = at(1, 14);
    const r = apply(s, { type: 'use_skill', target: 0, target2: 4 });
    expect(r.events.filter((e) => e.type === 'energy' && e.reason === 'stolen')).toMatchObject([{ seat: 1, amount: -10 }]);
  });
});
