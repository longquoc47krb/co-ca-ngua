import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, highestFreeStep, movesFor, RULE_PRESETS, type MatchState } from '../src';

/** Ghế 0 có các quân ở bậc chuồng `steps` (số dương = bậc, -1 = trong chuồng xuất quân); đi `die` bằng quân 0. */
function setup(steps: Record<number, number>, die: number, preset: 'nhanh' | 'chuan-viet' = 'nhanh'): { s: MatchState; gate: number } {
  // thưởng lượt khi lên bậc cao nhất: bỏ điều kiện kết thúc sớm của Tốc chiến để còn lượt mà thưởng
  const s = createMatch({ seats: [0, 1], config: { ...RULE_PRESETS[preset], endOnTopHome: false }, seed: 1, characters: { 0: 'c02', 1: 'c01' }, items: false });
  const gate = getMap(s.mapId).loopLength - 1;
  s.cooldowns = { 0: 9, 1: 9, 2: 9, 3: 9 };
  for (const [id, step] of Object.entries(steps)) s.pieces[Number(id)].prog = gate + step;
  const roll = { dice: [die], natural: [die] };
  const moves = movesFor(s, 0, roll);
  s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
  return { s, gate };
}
const bonus = (r: ReturnType<typeof apply>) => r.events.filter((e) => e.type === 'home_bonus');
const again = (r: ReturnType<typeof apply>) => r.state.turn.seat === 0 && r.state.turn.phase === 'ROLL';

describe('thưởng thêm lượt khi lên chuồng cao nhất còn trống', () => {
  it('bậc 6 còn trống: lên bậc 6 được thêm lượt', () => {
    const { s } = setup({ 0: 4 }, 2);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(bonus(r)).toEqual([{ type: 'home_bonus', seat: 0, pieceId: 0, step: 6 }]);
    expect(again(r)).toBe(true);
  });
  it('bậc 6 đã có quân: lên bậc 5 được thêm lượt', () => {
    const { s } = setup({ 1: 6, 0: 3 }, 2);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(bonus(r)[0]).toMatchObject({ step: 5 });
    expect(again(r)).toBe(true);
  });
  it('bậc 6 và 5 đã có quân: lên bậc 4 được thêm lượt', () => {
    const { s } = setup({ 1: 6, 2: 5, 0: 2 }, 2);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(bonus(r)[0]).toMatchObject({ step: 4 });
    expect(again(r)).toBe(true);
  });
  it('bậc 6, 5, 4 đã có quân: lên bậc 3 được thêm lượt, nhưng đó cũng là quân cuối nên thắng và không thêm lượt', () => {
    const { s } = setup({ 1: 6, 2: 5, 3: 4, 0: 1 }, 2);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.ranking).toContain(0); // ưu tiên điều kiện thắng
    expect(bonus(r)).toEqual([]);
  });
  it('lên bậc thấp hơn trong khi còn bậc cao hơn chưa lấp thì không được thưởng', () => {
    const { s } = setup({ 0: 1 }, 2); // bậc 1 → 3, bậc 6 còn trống
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(bonus(r)).toEqual([]);
    expect(again(r)).toBe(false);
  });
  it('lên bậc 5 khi bậc 6 còn trống thì không được thưởng', () => {
    const { s } = setup({ 0: 3 }, 2);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[0].prog).toBe(setup({ 0: 5 }, 2).s.pieces[0].prog);
    expect(bonus(r)).toEqual([]);
  });
  it('thưởng liên tiếp: quân khác tiếp tục lên bậc cao nhất mới thì lại được thưởng', () => {
    const a = setup({ 0: 4 }, 2);
    const r1 = apply(a.s, { type: 'move', pieceId: 0 });
    expect(again(r1)).toBe(true);
    const s2 = r1.state;
    s2.pieces[1].prog = a.gate + 3;
    const roll = { dice: [2], natural: [2] };
    const moves = movesFor(s2, 0, roll);
    s2.turn = { ...s2.turn, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
    const r2 = apply(s2, { type: 'move', pieceId: 1 });
    expect(bonus(r2)[0]).toMatchObject({ pieceId: 1, step: 5 });
    expect(again(r2)).toBe(true);
  });
  it('không cộng dồn: một hành động chỉ cấp đúng một lượt thưởng', () => {
    const { s } = setup({ 0: 4 }, 2);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events.filter((e) => e.type === 'extra_turn')).toHaveLength(1); // đúng một lượt thưởng
    expect(r.state.turn.chain).toBe(0);
    expect(r.state.turn.phase).toBe('ROLL');
    expect(bonus(r)).toHaveLength(1);
  });
  it('highestFreeStep: tính theo các bậc đã có quân nhà', () => {
    const { s } = setup({ 1: 6, 2: 5 }, 2);
    expect(highestFreeStep(s, s.pieces[0])).toBe(4);
    s.pieces[3].prog = -1;
    expect(highestFreeStep(s, s.pieces[0])).toBe(4);
  });
  it('luật Việt (lên từng bậc đúng số): lên bậc 6 cũng được thưởng', () => {
    const { s } = setup({ 0: 5 }, 6, 'chuan-viet');
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(bonus(r)[0]).toMatchObject({ step: 6 });
    expect(again(r)).toBe(true);
  });
  it('bot ưu tiên nước đi có thưởng', async () => {
    const { chooseMove, makeRng } = await import('../src');
    const { s, gate } = setup({ 0: 4, 1: 10 }, 2);
    s.pieces[1].prog = 10; // quân khác đi được trên đường vòng
    const m = chooseMove(s, 'hard', makeRng(3));
    expect((m as any).pieceId).toBe(0);
    expect(gate).toBeGreaterThan(0);
  });
});
