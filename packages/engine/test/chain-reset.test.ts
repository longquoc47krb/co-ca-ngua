import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, movablePieces, movesFor, ruleConfig, type MatchState, type Seat } from '../src';

const map = () => getMap('san-dinh');
const sameTile = (seat: Seat, q: number) => (((map().players[0].spawnIndex + q - map().players[seat].spawnIndex) % 48) + 48) % 48; // prog của `seat` trên cùng ô với quân ghế 0 ở prog q

/** Ghế 0 vừa tung `dice` sau `chain` lần liên tiếp ra mặt thêm lượt; quân ghế 0 ở prog 5, quân ghế 1 ở `enemyAt` (nếu có). */
function setup(chain: number, dice: number, enemyAt?: number): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 5, items: false });
  s.turn.seat = 0;
  s.pieces[0].prog = 5;
  s.pieces[1].prog = 60; // ghế 1 đang dẫn đầu, không có thưởng đá người dẫn đầu làm nhiễu
  if (enemyAt !== undefined) s.pieces[4].prog = sameTile(1, enemyAt);
  const roll = { dice: [dice], natural: [dice] };
  s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, moves: movesFor(s, 0, roll), chain, priorChain: chain - 1, legal: movablePieces(s, 0, dice) };
  return s;
}

describe('đá quân đặt lại chuỗi ra 1 hoặc 6 liên tiếp', () => {
  it('đá được quân ở lần thứ 3 thì không mất lượt, chuỗi về 0 và được tung tiếp', () => {
    const s = setup(3, 4, 9);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events.some((e) => e.type === 'captured')).toBe(true);
    expect(r.events.some((e) => e.type === 'triple_extra')).toBe(false);
    expect(r.state.turn.seat).toBe(0);
    expect(r.state.turn.phase).toBe('ROLL');
    expect(r.state.turn.chain).toBe(0);
  });

  it('lần thứ 3 mà không đá được ai thì vẫn đi nước đó rồi mới mất lượt', () => {
    const s = setup(3, 4);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[0].prog).toBe(9);
    expect(r.events.some((e) => e.type === 'triple_extra')).toBe(true);
    expect(r.state.turn.seat).toBe(1);
  });

  it('đá được quân ở lần thứ 2 thì chuỗi bắt đầu lại, lần tung sau không bị tính là lần thứ 3', () => {
    const s = setup(2, 4, 9);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.turn.seat).toBe(0);
    expect(r.state.turn.chain).toBe(0);
    // tung tiếp liên tiếp ra mặt thêm lượt: phải mất ba lần nữa mới bị phạt
    const again = r.state.turn;
    expect(again.phase).toBe('ROLL');
    expect(again.priorChain).toBe(0);
  });

  it('đá liên tiếp nhiều lần: mỗi lần đều đặt lại chuỗi', () => {
    let s = setup(3, 4, 9);
    let r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.turn.chain).toBe(0);
    s = r.state;
    s.pieces[0].prog = 5;
    s.pieces[5].prog = sameTile(1, 8);
    const roll = { dice: [3], natural: [3] };
    s.turn = { ...s.turn, phase: 'MOVE', ...roll, moves: movesFor(s, 0, roll), chain: 3, priorChain: 2, legal: movablePieces(s, 0, 3) };
    r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events.some((e) => e.type === 'triple_extra')).toBe(false);
    expect(r.state.turn.seat).toBe(0);
    expect(r.state.turn.chain).toBe(0);
  });
});
