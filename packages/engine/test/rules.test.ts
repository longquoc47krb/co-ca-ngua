import { describe, expect, it } from 'vitest';
import {
  apply, createMatch, getMap, legalActions, movablePieces, movesFor, RULE_PRESETS, targetFor, tileIndex,
  seedState, type MatchState, type Seat,
} from '../src';

function fresh(preset: 'chuan-viet' | 'nhanh' = 'chuan-viet', seats: Seat[] = [0, 1, 2, 3]): MatchState {
  const s = createMatch({ seats, config: RULE_PRESETS[preset], seed: 7 });
  s.turn.seat = seats[0];
  return s;
}
function put(s: MatchState, seat: Seat, k: number, prog: number) { s.pieces[seat * 4 + k].prog = prog; }
function setMove(s: MatchState, seat: Seat, dice: number) {
  const roll = { dice: [dice], natural: [dice] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, moves, chain: s.config.extraRolls.includes(dice) ? 1 : 0, legal: movablePieces(s, seat, dice) };
}

describe('bản đồ', () => {
  const m = getMap('san-dinh');
  it('đường vòng 48 ô, mỗi màu có cửa chuồng cách ô xuất quân 47 bước', () => {
    expect(m.tiles).toHaveLength(48);
    for (const seat of [0, 1, 2, 3] as Seat[]) {
      expect(tileIndex(getMap('san-dinh'), seat, 0)).toBe(m.tiles.findIndex((t) => t.id === m.players[seat].spawn));
      expect(tileIndex(getMap('san-dinh'), seat, 47)).toBe(m.tiles.findIndex((t) => t.id === m.players[seat].gate));
      expect(m.players[seat].home).toHaveLength(6);
    }
  });
});

const to = (s: MatchState, k: number, d: number) => targetFor(s, s.pieces[k], { dice: [d], natural: [d] });

describe('luật Chuẩn Việt', () => {
  it('ra quân khi tung 1 hoặc 6', () => {
    const s = fresh();
    for (let d = 2; d <= 5; d++) expect(movablePieces(s, 0, d)).toEqual([]);
    for (const d of [1, 6]) expect(movablePieces(s, 0, d)).toHaveLength(4);
  });

  it('ra quân đá quân đối thủ đang ở ô xuất quân', () => {
    const s = fresh();
    // quân xanh dương (ghế 1) đứng đúng ô xuất quân của ghế 0
    const idx = tileIndex(getMap('san-dinh'), 0, 0);
    put(s, 1, 0, (idx - tileIndex(getMap('san-dinh'), 1, 0) + 48) % 48);
    setMove(s, 0, 6);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events.some((e) => e.type === 'captured')).toBe(true);
    expect(r.state.pieces[4].prog).toBe(-1);
    expect(r.state.pieces[0].prog).toBe(0);
  });

  it('không cản; ba quân mình được đứng chung, quân thứ tư thì không', () => {
    const s = fresh();
    put(s, 0, 0, 5);
    put(s, 0, 1, 8);
    expect(to(s, 0, 4)).toBe(9); // đi ngang qua
    expect(to(s, 0, 3)).toBe(8); // ghép cặp
    put(s, 0, 2, 8);
    expect(to(s, 0, 3)).toBe(8); // ba quân một ô
    put(s, 0, 3, 8);
    expect(to(s, 0, 3)).toBeNull();
  });

  it('đá quân khi dừng đúng ô đối thủ', () => {
    const s = fresh();
    put(s, 0, 0, 5);
    put(s, 1, 0, (tileIndex(getMap('san-dinh'), 0, 9) - tileIndex(getMap('san-dinh'), 1, 0) + 48) % 48);
    setMove(s, 0, 4);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events.filter((e) => e.type === 'captured')).toHaveLength(1);
    expect(r.state.pieces[4].prog).toBe(-1);
    expect(r.state.stats[0].captures).toBe(1);
  });

  it('từ đường đua đi thẳng vào chuồng; từ cửa tung k lên bậc k; từ bậc n cần đúng n+1', () => {
    const s = fresh();
    s.gates = { 0: { pieceId: 0, turn: 1 } };
    put(s, 0, 0, 45);
    expect(to(s, 0, 2)).toBe(47); // đúng cửa
    expect(to(s, 0, 3)).toBe(48); // dư 1 → bậc 1
    expect(to(s, 0, 6)).toBe(51); // dư 4 → bậc 4
    put(s, 0, 1, 48); // quân mình ở bậc 1 không chặn đường, nhưng không đứng chung bậc
    expect(to(s, 0, 3)).toBeNull();
    expect(to(s, 0, 4)).toBe(49);
    put(s, 0, 1, -1);
    put(s, 0, 0, 47);
    expect(to(s, 0, 4)).toBe(51); // bậc 4
    put(s, 0, 0, 49); // bậc 2
    expect(to(s, 0, 3)).toBe(50);
    expect(to(s, 0, 2)).toBeNull();
    put(s, 0, 0, 53); // bậc 6 là cuối
    expect(to(s, 0, 6)).toBeNull();
  });

  it('thắng khi 4 quân ở bậc 3–6', () => {
    const s = fresh('chuan-viet', [0, 1]);
    put(s, 0, 0, 51); put(s, 0, 1, 52); put(s, 0, 2, 53);
    put(s, 0, 3, 49); // bậc 2 → lên bậc 3 cần tung 3
    setMove(s, 0, 3);
    expect(s.turn.legal).toContain(3);
    const r = apply(s, { type: 'move', pieceId: 3 });
    expect(r.state.ranking[0]).toBe(0);
    expect(r.state.status).toBe('finished'); // chỉ còn 1 người chơi → kết thúc
  });

  it('tung 6 được tung tiếp, ba lần 6 liên tiếp mà không đá được quân thì mất lượt (vẫn đi nước thứ 3)', () => {
    let s = fresh();
    put(s, 0, 0, 10);
    setMove(s, 0, 6);
    let r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.turn.seat).toBe(0);
    expect(r.state.turn.phase).toBe('ROLL');
    // ép sixes = 2 rồi tung ra 6 → mất lượt
    s = fresh();
    s.turn.chain = 2;
    for (let seed = 1; seed < 400; seed++) {
      s.rng = seedState(seed);
      const res = apply(s, { type: 'roll' });
      const rolled = res.events.find((e) => e.type === 'rolled') as any;
      if (rolled.values[0] === 6) {
        // lần thứ 3 vẫn được đi; không đá được ai thì mất lượt sau khi đi
        expect(res.state.turn.seat).toBe(0);
        const mv = res.state.turn.moves[0];
        const after = mv ? apply(res.state, { type: 'move', pieceId: mv.pieceId, die: mv.die }) : apply(res.state, { type: 'pass' });
        expect(after.events.some((e) => e.type === 'triple_extra')).toBe(true);
        expect(after.state.turn.seat).toBe(1);
        return;
      }
    }
    throw new Error('không tìm thấy seed tung 6');
  });

  it('không có nước đi thì chuyển lượt', () => {
    const s = fresh();
    for (let seed = 1; seed < 400; seed++) {
      s.rng = seedState(seed);
      const res = apply(s, { type: 'roll' });
      const rolled = res.events.find((e) => e.type === 'rolled') as any;
      if (![1, 6].includes(rolled.values[0])) {
        expect(res.events.some((e) => e.type === 'no_moves')).toBe(true);
        expect(res.state.turn.seat).toBe(1);
        return;
      }
    }
  });

  it('từ chối hành động sai pha / sai quân', () => {
    const s = fresh();
    expect(() => apply(s, { type: 'move', pieceId: 0 })).toThrow();
    setMove(s, 0, 6);
    expect(() => apply(s, { type: 'move', pieceId: 5 })).toThrow();
    expect(legalActions(s, 1)).toEqual([]);
  });
});

describe('luật Nhanh', () => {
  it('ra quân bằng 1 hoặc 6; không có luật chặn; được đứng cặp', () => {
    const s = fresh('nhanh');
    expect(movablePieces(s, 0, 1)).toHaveLength(4);
    put(s, 0, 0, 5); put(s, 0, 1, 8);
    expect(to(s, 0, 4)).toBe(9); // nhảy qua quân ở 8
    expect(to(s, 0, 3)).toBe(8); // đứng chung với quân mình
  });
  it('vào cột đích theo số xúc xắc, không vượt bậc 6', () => {
    const s = fresh('nhanh');
    s.gates = { 0: { pieceId: 0, turn: 1 } };
    put(s, 0, 0, 45);
    expect(to(s, 0, 5)).toBe(50);
    expect(to(s, 0, 6)).toBe(51);
    put(s, 0, 0, 52);
    expect(to(s, 0, 2)).toBeNull();
  });
});

describe('rời trận', () => {
  it('forfeit trả quân về chuồng, chuyển lượt, còn 1 người thì kết thúc', () => {
    const s = fresh('chuan-viet', [0, 1, 2]);
    put(s, 0, 0, 10);
    let r = apply(s, { type: 'forfeit', seat: 0 });
    expect(r.state.turn.seat).toBe(1);
    expect(r.state.pieces[0].prog).toBe(-1);
    r = apply(r.state, { type: 'forfeit', seat: 1 });
    expect(r.state.status).toBe('finished');
    expect(r.state.ranking[0]).toBe(2);
  });
});
