import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, itemOptions, movesFor, ruleConfig, tileIndex, type MatchState } from '../src';
import { ITEMS } from '@ccn/content';

/** Bàn thuận lợi cho mọi món: quân mình và đối thủ nằm trên đường đua, đối thủ có năng lượng, túi, bẫy, kỹ năng và hồi chiêu. */
function friendly(item: string, phase: 'ROLL' | 'MOVE', v = 0): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 7, items: true, characters: { 0: 'c01', 1: 'c04' } });
  s.turn.seat = 0;
  s.itemTiles = [];
  const map = getMap(s.mapId);
  const forSeat1 = (p: number) => (tileIndex(map, 0, p) - tileIndex(map, 1, 0) + map.loopLength) % map.loopLength;
  for (const [id, prog] of [[0, 12], [1, 20], [2, 30]]) s.pieces[id].prog = prog;
  for (const [id, prog] of [[4, forSeat1(15)], [5, forSeat1(24)], [6, forSeat1(34)]]) s.pieces[id].prog = prog;
  s.inventory[0] = [item, 'item.phu_khien_men'];
  s.inventory[1] = ['item.phu_gieo_lai', 'item.phu_hat_lui'];
  s.energy[0] = 100; s.energy[1] = 60;
  s.cooldowns[0] = 3;
  s.traps.push({ tile: tileIndex(map, 1, 3), owner: 1, back: 3, expires: 99 });
  s.hist = { 0: [[12, 20, 30, -1], [8, 16, 26, -1]] } as MatchState['hist'];
  if (v === 1) {
    s.energy[0] = 40;
    s.effects.push({ kind: 'slow', pieceId: 0, turns: 2, amount: 1 } as never, { kind: 'shield', pieceId: 5, turns: 2 } as never);
    s.pieces[5].prog = ((tileIndex(map, 0, 17) - tileIndex(map, 1, 0)) + map.loopLength) % map.loopLength;
    s.pieces[4].prog = ((tileIndex(map, 0, 14) - tileIndex(map, 1, 0)) + map.loopLength) % map.loopLength;
  }
  if (phase === 'MOVE') {
    const roll = { dice: [3], natural: [3] };
    const moves = movesFor(s, 0, roll);
    s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, chain: 0, moves, legal: moves.map((m) => m.pieceId) };
  }
  return s;
}


describe('rà soát vật phẩm', () => {
  it('mọi vật phẩm đều dùng được trong ít nhất một bàn thuận lợi (trước hoặc sau khi tung)', () => {
  const bad: string[] = [];
  for (const it of Object.values(ITEMS)) {
    let ok = false; let note = '';
    for (const [phase, v] of [['ROLL', 0], ['MOVE', 0], ['ROLL', 1], ['MOVE', 1]] as const) {
      try {
        const s = friendly(it.id, phase, v);
        const opt = itemOptions(s).find((o) => o.slot === 0);
        if (!opt) { note += ` ${phase}:khong-co-lua-chon`; continue; }
        const t = opt.targets ? opt.targets[0] : undefined;
        const t2 = opt.targets2 ? (Array.isArray(opt.targets2) ? opt.targets2[0] : Object.values(opt.targets2)[0]?.[0]) : undefined;
        apply(s, { type: 'use_item', slot: 0, target: t, target2: t2 } as never); ok = true; break;
      } catch (e) { note += ` ${phase}:loi(${(e as Error).message})`; }
    }
    if (!ok) bad.push(it.id + note);
  }
  expect(bad).toEqual([]);
  });
});
