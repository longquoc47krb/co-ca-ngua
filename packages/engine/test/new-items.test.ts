import { describe, expect, it } from 'vitest';
import {
  apply, createMatch, itemOptions, legalActions, movesFor, ruleConfig, tileIndex, getMap, validateAction,
  type MatchState, type Seat,
} from '../src';

/** Trận 2 người (ghế 0 và 1), ghế 0 đang tới lượt với một món trong túi. */
function setup(item: string, progs: Record<number, number>, dice: 1 | 2 = 1): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', dice), seed: 5, items: true });
  s.turn.seat = 0;
  s.itemTiles = [];
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.inventory[0] = [item];
  s.energy[0] = 100; // đủ năng lượng cho mọi món (chi phí theo độ hiếm có test riêng)
  return s;
}
/** prog theo ghế 1 của ô mà ghế 0 thấy ở prog `p` */
const forSeat1 = (s: MatchState, p: number) => {
  const map = getMap(s.mapId);
  return (tileIndex(map, 0, p) - tileIndex(map, 1, 0) + map.loopLength) % map.loopLength;
};
function setRoll(s: MatchState, seat: Seat, d: number) {
  const roll = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, chain: 0, moves, legal: moves.map((m) => m.pieceId) };
}

describe('Dây Thừng', () => {
  it('đổi chỗ hai quân theo đúng ô trên bàn', () => {
    const s = setup('item.phu_ao_lua', { 0: 5 });
    s.pieces[4].prog = forSeat1(s, 15);
    const r = apply(s, { type: 'use_item', slot: 0, target: 0, target2: 4 });
    expect(r.state.pieces[0].prog).toBe(15);
    expect(r.state.pieces[4].prog).toBe(forSeat1(s, 5));
    expect(r.state.turn.phase).toBe('ROLL');
    expect(r.state.inventory[0]).toEqual([]);
  });

  it('không đổi quân trong cặp, và từ chối mục tiêu thiếu', () => {
    const s = setup('item.phu_ao_lua', { 0: 5, 1: 5, 2: 9 });
    s.pieces[4].prog = forSeat1(s, 17);
    expect(itemOptions(s)[0].targets).toEqual([2]);
    expect(() => validateAction(s, 0, { type: 'use_item', slot: 0, target: 2 })).toThrow();
    expect(() => apply(s, { type: 'use_item', slot: 0, target: 0, target2: 4 })).toThrow();
  });

  it('chỉ đổi với quân phía trước trong 12 ô', () => {
    const s = setup('item.phu_ao_lua', { 0: 10 });
    for (const [at, ok] of [[22, true], [23, false], [6, false]] as const) {
      s.pieces[4].prog = forSeat1(s, at);
      expect(itemOptions(s).length > 0).toBe(ok);
    }
  });
});

describe('Móng Sắt', () => {
  it('đi lùi đúng số vừa tung và đá quân phía sau', () => {
    const s = setup('item.phu_song_nguoc', { 0: 10 });
    s.pieces[4].prog = forSeat1(s, 7);
    setRoll(s, 0, 3);
    const used = apply(s, { type: 'use_item', slot: 0 }).state;
    expect(used.turn).toMatchObject({ reverse: true, moves: [{ pieceId: 0 }] });
    const r = apply(used, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[0].prog).toBe(7);
    expect(r.state.pieces[4].prog).toBe(-1);
  });

  it('không lùi quá ô xuất quân', () => {
    const s = setup('item.phu_song_nguoc', { 0: 2 });
    setRoll(s, 0, 5);
    expect(itemOptions(s)).toEqual([]);
  });
});

describe('Chuông Ngủ', () => {
  it('quân bị ru ngủ đứng yên đúng một lượt của chủ nó', () => {
    const s = setup('item.phu_dong_bang', { 0: 5, 4: 10 });
    let next = apply(s, { type: 'use_item', slot: 0, target: 4 }).state;
    setRoll(next, 0, 2);
    next = apply(next, { type: 'move', pieceId: 0 }).state;
    expect(next.turn.seat).toBe(1);
    expect(movesFor(next, 1, { dice: [3], natural: [3] })).toEqual([]);
    setRoll(next, 1, 3);
    const r = apply(next, { type: 'pass' });
    expect(r.events.map((e) => e.type)).toContain('woke');
    // hết ngủ thì được miễn nhiễm khống chế ở lượt chính kế tiếp
    expect(r.state.effects.map((e) => e.kind)).toEqual(['cc_immunity']);
  });
});

describe('Túi Thần Tài', () => {
  it('1 xúc xắc: chọn mặt rồi đi như vừa tung', () => {
    const s = setup('item.tui_than_tai', { 0: 5 });
    const r = apply(s, { type: 'use_item', slot: 0, target: 4 });
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'rolled', values: [4] }));
    expect(r.state.turn).toMatchObject({ phase: 'MOVE', dice: [4] });
  });

  it('2 xúc xắc: chọn cả hai viên, ra đôi vẫn được thêm lượt', () => {
    const s = setup('item.tui_than_tai', {}, 2);
    expect(legalActions(s, 0).filter((a) => a.type === 'use_item')).toHaveLength(36);
    const r = apply(s, { type: 'use_item', slot: 0, target: 3, target2: 3 });
    expect(r.state.turn).toMatchObject({ dice: [3, 3], chain: 1 });
  });
});

describe('năng lượng khi dùng vật phẩm', () => {
  it('dùng vật phẩm tốn năng lượng theo độ hiếm và bị chặn khi thiếu', () => {
    const s = setup('item.phu_khien_men', { 0: 10 }); // hiếm "common": 10
    s.energy[0] = 9;
    expect(itemOptions(s)).toHaveLength(0);
    s.energy[0] = 50;
    expect(itemOptions(s)).toHaveLength(1);
    const r = apply(s, { type: 'use_item', slot: 0, target: 0 });
    expect(r.state.energy[0]).toBe(40);
    expect(r.events).toContainEqual({ type: 'energy', seat: 0, amount: -10, total: 40, reason: 'item_cost' });
  });
  it('Bình Năng Lượng hồi năng lượng và không tốn', () => {
    const s = setup('item.binh_nang_luong', { 0: 10 });
    s.energy[0] = 0;
    const r = apply(s, { type: 'use_item', slot: 0 });
    expect(r.state.energy[0]).toBe(30);
  });
});
