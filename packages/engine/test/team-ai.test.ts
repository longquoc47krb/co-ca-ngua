import { describe, expect, it } from 'vitest';
import { RULE_PRESETS, TEAM_W, apply, chooseAction, createMatch, getMap, makeRng, movesFor, setTeamAware, type MatchState, type Seat } from '../src';

const MAP = getMap('san-dinh');
const L = MAP.loopLength;
const at = (seat: Seat, tile: number) => (tile - MAP.players[seat].spawnIndex + L) % L;
function setup(): MatchState {
  const s = createMatch({ seats: [0, 1, 2, 3], config: { ...RULE_PRESETS['chuan-viet'], teams: true }, seed: 5 });
  s.turn.seat = 0;
  // quân 0 (xa hơn) sẽ hạ cánh ngay trước quân đồng đội; quân 1 hạ cánh ở chỗ trống
  s.pieces[0].prog = 20; s.pieces[1].prog = 17;
  s.pieces[8].prog = at(2, 22); // đồng đội: ô vòng 22 theo hệ ghế 2
  const ring = (seat: Seat, prog: number) => (prog + MAP.players[seat].spawnIndex) % L;
  // đẩy quân đồng đội về đúng 2 ô phía sau điểm hạ cánh của quân 0 (prog 20+3=23 → ô vòng 23+spawn0)
  s.pieces[8].prog = at(2, ring(0, 23) - 2 + L);
  const r = { dice: [3], natural: [3] };
  const moves = movesFor(s, 0, r);
  s.turn = { ...s.turn, phase: 'MOVE', ...r, chain: 0, moves, legal: moves.map((m) => m.pieceId) };
  return s;
}
const choose = (s: MatchState) => { const a = chooseAction(s, 'medium', makeRng(1)); return a.type === 'move' ? a.pieceId : -1; };

describe('AI đội', () => {
  it('đặt trước đồng đội một ô phải trả giá: đổi trọng số làm đổi lựa chọn', () => {
    const s = setup();
    expect(s.turn.legal).toEqual(expect.arrayContaining([0, 1]));
    const saved = TEAM_W.mateBlock;
    try {
      setTeamAware([]);               // AI cũ: không biết đồng đội
      const old = choose(s);
      setTeamAware(null);
      TEAM_W.mateBlock = 1000;        // chặn đồng đội đắt đến mức không thể chọn
      expect(choose(s)).toBe(1);
      TEAM_W.mateBlock = 0;
      expect(choose(s)).toBe(old);
    } finally { TEAM_W.mateBlock = saved; setTeamAware(null); }
  });
  it('người hoàn thành 4/4 được ưu tiên', () => {
    const s = createMatch({ seats: [0, 1, 2, 3], config: { ...RULE_PRESETS['chuan-viet'], teams: true }, seed: 5 });
    s.turn.seat = 0;
    for (let i = 1; i < 4; i++) s.pieces[i].prog = L + i + 2;
    s.pieces[0].prog = L - 1;
    s.pieces[4].prog = at(1, 3); // đối thủ có quân khác để cạnh tranh sự chú ý
    const r = { dice: [3], natural: [3] };
    const moves = movesFor(s, 0, r);
    s.turn = { ...s.turn, phase: 'MOVE', ...r, chain: 0, moves, legal: moves.map((m) => m.pieceId) };
    expect(apply(s, chooseAction(s, 'medium', makeRng(1))).events.map((e) => e.type)).toContain('player_completed');
  });
});
