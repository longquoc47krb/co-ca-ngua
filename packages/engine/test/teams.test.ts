import { describe, expect, it } from 'vitest';
import { apply, chooseAction, createMatch, getMap, itemOptions, makeRng, skillOption, movesFor, RULE_PRESETS, teamScore, victimsAt, type MatchState, type Seat } from '../src';

const MAP = getMap('san-dinh');
const L = MAP.loopLength;
/** prog của `seat` khi đứng ở ô vòng `tile` */
const at = (seat: Seat, tile: number) => (tile - MAP.players[seat].spawnIndex + L) % L;
const config = { ...RULE_PRESETS['chuan-viet'], teams: true };
const match = (extra: Partial<Parameters<typeof createMatch>[0]> = {}): MatchState => {
  const s = createMatch({ seats: [0, 1, 2, 3], config, seed: 1, ...extra });
  s.turn.seat = 0;
  return s;
};
const roll = (s: MatchState, seat: Seat, d: number) => {
  const r = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, r);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...r, chain: 0, moves, legal: moves.map((m) => m.pieceId) };
  return s;
};

describe('đồng đội 2v2', () => {
  it('cần đủ 4 ghế', () => {
    expect(() => createMatch({ seats: [0, 2], config, seed: 1 })).toThrow();
  });
  it('không đá quân đồng đội, vẫn đá đối thủ', () => {
    const s = match();
    s.pieces[0].prog = at(0, 14);
    s.pieces[8].prog = at(2, 17); // đồng đội
    expect(victimsAt(s, 0, at(0, 17))).toEqual([]);
    const r = apply(roll(s, 0, 3), { type: 'move', pieceId: 0 });
    expect(r.events.map((e) => e.type)).not.toContain('captured');
    s.pieces[4].prog = at(1, 17);
    expect(victimsAt(s, 0, at(0, 17)).map((p) => p.id)).toEqual([4]);
  });
  it('người đã về hết điều khiển quân đồng đội; đội thắng khi cả hai về hết', () => {
    const s = match();
    for (let i = 0; i < 4; i++) s.pieces[i].prog = L + i + 2; // bậc 3–6: đã về hết
    for (let i = 8; i < 11; i++) s.pieces[i].prog = L + (i - 8) + 3;
    s.pieces[11].prog = L - 1; // ở cửa chuồng, còn bậc 3 trống
    roll(s, 0, 3);
    expect(s.turn.legal).toEqual([11]);
    const r = apply(s, { type: 'move', pieceId: 11 });
    expect(r.state.status).toBe('finished');
    expect(r.state.winnerTeam).toBe(0);
    expect(r.state.ranking.slice(0, 2).sort()).toEqual([0, 2]);
  });
  it('một người về hết chưa thắng; đá quân được cộng điểm đội', () => {
    const s = match();
    for (let i = 0; i < 3; i++) s.pieces[i].prog = L + i + 3;
    s.pieces[3].prog = L - 1;
    const r = apply(roll(s, 0, 3), { type: 'move', pieceId: 3 });
    expect(r.state.status).toBe('playing');
    expect(r.state.ranking).toEqual([]);
    expect(teamScore(r.state, 0)).toBe(40); // quân về đầu tiên của trận
  });
  it('hết giờ: đội nhiều điểm hơn thắng', () => {
    const s = match();
    s.stats[1].score = 30;
    s.pieces[0].prog = 20;
    const r = apply(s, { type: 'timeup' });
    expect(r.state.winnerTeam).toBe(1);
    expect(r.state.ranking.slice(0, 2).sort()).toEqual([1, 3]);
  });
  it('máy chơi được trọn trận 2v2 có nhân vật và vật phẩm', () => {
    for (const seed of [2, 7]) {
      let s = createMatch({ seats: [0, 1, 2, 3], config: { ...RULE_PRESETS.nhanh, teams: true }, seed, items: true, characters: { 0: 'c02', 1: 'c04', 2: 'c06', 3: 'c08' } });
      const rng = makeRng(seed);
      for (let n = 0; n < 6000 && s.status === 'playing'; n++) {
        const action = chooseAction(s, 'medium', rng);
        try { s = apply(s, action).state; } catch (e) { console.log(JSON.stringify(action), s.turn.seat, s.characters[s.turn.seat], JSON.stringify(skillOption(s)), s.inventory[s.turn.seat], JSON.stringify(itemOptions(s).map((o) => [o.slot, o.item.id, o.targets, o.targets2]))); throw e; }
      }
      expect(s.status).toBe('finished');
      expect(s.ranking).toHaveLength(4);
      expect(s.winnerTeam).toBeDefined();
    }
  }, 120_000);
});
