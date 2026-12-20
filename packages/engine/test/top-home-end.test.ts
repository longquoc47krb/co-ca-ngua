import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, movesFor, RULE_PRESETS, type MatchState, type RuleConfig } from '../src';

function setup(config: RuleConfig, die: number): MatchState {
  const s = createMatch({ seats: [0, 1, 2, 3], config, seed: 1 });
  s.pieces[0].prog = getMap(s.mapId).loopLength - 1 + 4; // bậc 4 của ghế 0
  const roll = { dice: [die], natural: [die] };
  const moves = movesFor(s, 0, roll);
  s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
  return s;
}

describe('Tốc chiến: quân đầu tiên lên bậc 6 là thắng', () => {
  it('không còn giới hạn thời gian', () => {
    expect(RULE_PRESETS.nhanh.maxMatchSeconds).toBeNull();
  });
  it('lên bậc 6 thì trận kết thúc, chủ quân đứng hạng nhất', () => {
    const r = apply(setup(RULE_PRESETS.nhanh, 2), { type: 'move', pieceId: 0 });
    expect(r.state.status).toBe('finished');
    expect(r.state.endReason).toBe('top-home');
    expect(r.state.ranking[0]).toBe(0);
    expect(r.state.ranking).toHaveLength(4);
  });
  it('luật đi giống Cổ điển, chỉ khác leo chuồng tự do và cách kết thúc', () => {
    const { preset: _a, exactHome: _b, maxMatchSeconds: _c, endOnTopHome: _d, startPieces: _s, ...fast } = RULE_PRESETS.nhanh;
    const { preset: _e, exactHome: _f, maxMatchSeconds: _g, endOnTopHome: _h, ...classic } = RULE_PRESETS['chuan-viet'];
    expect(fast).toEqual(classic);
  });
  it('mở màn mỗi ghế có 1 quân ở ô xuất phát; Cổ điển thì không', () => {
    const onBoard = (config: RuleConfig) => createMatch({ seats: [0, 2], config, seed: 1 }).pieces.filter((p) => p.prog === 0).map((p) => p.seat);
    expect(onBoard(RULE_PRESETS.nhanh)).toEqual([0, 2]);
    expect(onBoard(RULE_PRESETS['chuan-viet'])).toEqual([]);
  });
  it('người còn lại xếp theo số quân đã đá, hơn cả tiến độ', () => {
    const s = setup(RULE_PRESETS.nhanh, 2);
    s.stats[2].captures = 3;
    s.stats[3].captures = 1;
    s.pieces.find((p) => p.seat === 1)!.prog = 30;
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.ranking).toEqual([0, 2, 3, 1]);
  });
  it('đấu đội: đội của quân đó thắng dù đội kia nhiều điểm hơn', () => {
    const s = setup({ ...RULE_PRESETS.nhanh, teams: true }, 2);
    s.stats[1].score = 999;
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.status).toBe('finished');
    expect(r.state.winnerTeam).toBe(0);
  });
  it('mới lên bậc 5 thì chưa kết thúc; Cổ điển lên bậc 6 cũng chưa kết thúc', () => {
    expect(apply(setup(RULE_PRESETS.nhanh, 1), { type: 'move', pieceId: 0 }).state.status).not.toBe('finished');
    const classic = setup(RULE_PRESETS['chuan-viet'], 6);
    classic.pieces[0].prog += 1; // Cổ điển lên từng bậc đúng số: từ bậc 5 tung 6
    classic.turn.moves = movesFor(classic, 0, { dice: [6], natural: [6] });
    expect(apply(classic, { type: 'move', pieceId: 0 }).state.status).not.toBe('finished');
  });
});
