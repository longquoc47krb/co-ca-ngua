import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, ITEMS, movesFor, RULE_PRESETS, SKILLS, skillOption, tileIndex, type MatchState } from '../src';

/** Quân 0 (ghế 0) ở `from`, bẫy của ghế 2 nằm ở ô `trapAt` tính theo đường đi của ghế 0. */
function setup(from: number, die: number, trapAt: number, onPass: boolean): MatchState {
  const s = createMatch({ seats: [0, 2], config: RULE_PRESETS['chuan-viet'], seed: 1 });
  s.pieces[0].prog = from;
  s.traps = [{ tile: tileIndex(getMap(s.mapId), 0, trapAt), owner: 2, back: 4, expires: 99, ...(onPass ? { onPass } : {}) }];
  const roll = { dice: [die], natural: [die] };
  const moves = movesFor(s, 0, roll);
  s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
  return s;
}
const move = (s: MatchState) => apply(s, { type: 'move', pieceId: 0 });

describe('bẫy: đi qua', () => {
  it('kỹ năng Bẫy Rễ khai báo đi qua cũng dính', () => {
    const skill = Object.values(SKILLS).find((k) => k.effects.some((e) => e.op === 'place_trap'))!;
    expect(skill.effects[0]).toMatchObject({ op: 'place_trap', onPass: true });
  });
  it('đi ngang bẫy: dừng ở ô bẫy rồi lùi 4, bẫy mất', () => {
    const r = move(setup(10, 5, 12, true));
    expect(r.state.pieces[0].prog).toBe(8);
    expect(r.state.traps).toHaveLength(0);
    expect(r.events.find((e) => e.type === 'moved')).toMatchObject({ to: 12, path: [11, 12] });
    expect(r.events.find((e) => e.type === 'trap_triggered')).toMatchObject({ from: 12, to: 8 });
  });
  it('bẫy không có đi qua (vật phẩm): đi ngang thì không sao, dừng đúng ô mới dính', () => {
    expect(move(setup(10, 5, 12, false)).state.pieces[0].prog).toBe(15);
    expect(move(setup(10, 2, 12, false)).state.pieces[0].prog).toBe(8);
  });
  it('khiên đỡ được: đi hết nước, mất khiên và bẫy', () => {
    const s = setup(10, 5, 12, true);
    s.effects.push({ kind: 'shield', pieceId: 0, turns: 2 });
    const r = move(s);
    expect(r.state.pieces[0].prog).toBe(15);
    expect(r.state.traps).toHaveLength(0);
    expect(r.state.effects.some((e) => e.kind === 'shield' && e.pieceId === 0)).toBe(false);
  });
});

describe('bẫy: đặt ở ô an toàn', () => {
  const map = getMap(createMatch({ seats: [0, 2], config: RULE_PRESETS['chuan-viet'], seed: 1 }).mapId);
  const safeProg = [...Array(map.loopLength).keys()].find((p) => p > 3 && map.tiles[tileIndex(map, 0, p)].type === 'safe')!;
  const offsets = (others: Record<number, number>) => {
    const s = createMatch({ seats: [0, 2], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: 'c05' }, skillOverrides: { 0: 'skill.re_cuon' } });
    s.pieces[0].prog = safeProg + 1;
    for (const [id, prog] of Object.entries(others)) s.pieces[Number(id)].prog = prog;
    s.turn = { ...s.turn, seat: 0, phase: 'ROLL' };
    s.energy[0] = 999;
    s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
    return skillOption(s)!.targets2![0];
  };
  it('ô trống thì đặt được, có quân đứng thì không', () => {
    expect(offsets({})).toContain(1);
    expect(offsets({ 1: safeProg })).not.toContain(1);
  });
});

describe('bẫy: vật phẩm Bùa Bẫy Rễ', () => {
  it('chọn được ô phía sau quân và đi ngang cũng dính', () => {
    expect(ITEMS['item.phu_re_cuon']).toMatchObject({ target: 'trap_spot' });
    expect(ITEMS['item.phu_re_cuon'].effects[0]).toMatchObject({ onPass: true, behind: 3 });
  });
});
