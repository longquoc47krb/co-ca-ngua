import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, movesFor, RULE_PRESETS, tileIndex, victimsAt } from '../src';

describe('ô an toàn ở 4 góc', () => {
  it('mỗi bản đồ có đúng 4 ô an toàn cách đều nhau', () => {
    for (const id of ['san-dinh', 'san-dinh-56']) {
      const map = getMap(id);
      const safe = map.tiles.flatMap((t, i) => (t.type === 'safe' ? [i] : []));
      expect(safe).toEqual([0, 1, 2, 3].map((k) => (k * map.loopLength) / 4));
    }
  });

  it('đi tới ô an toàn có quân đối thủ: đứng chung, không ai bị đá', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1 });
    const map = getMap(s.mapId);
    s.pieces[0].prog = 2;
    s.pieces[4].prog = (12 - map.players[1].spawnIndex + map.loopLength) % map.loopLength;
    expect(tileIndex(map, 1, s.pieces[4].prog)).toBe(12);
    const roll = { dice: [3], natural: [3] };
    const moves = movesFor(s, 0, roll);
    s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
    expect(victimsAt(s, 0, 5)).toEqual([]);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events.map((e) => e.type)).not.toContain('captured');
    expect(r.state.pieces[0].prog).toBe(5);
    expect(r.state.pieces[4].prog).toBe(s.pieces[4].prog);
  });
});
