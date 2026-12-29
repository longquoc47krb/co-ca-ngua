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
  it('không đá quân đồng đội, vẫn đá đối thủ; ô có quân đồng đội không phải nước đi hợp lệ', () => {
    const s = match();
    s.pieces[0].prog = at(0, 14);
    s.pieces[8].prog = at(2, 17); // đồng đội
    expect(victimsAt(s, 0, at(0, 17))).toEqual([]);
    expect(movesFor(s, 0, { dice: [3], natural: [3] }).map((m) => m.pieceId)).not.toContain(0);
    s.pieces[4].prog = at(1, 17);
    expect(victimsAt(s, 0, at(0, 17)).map((p) => p.id)).toEqual([4]);
  });
  it('quân mình vẫn đi qua quân đồng đội (không chặn), chỉ không dừng chung ô', () => {
    const s = match();
    s.pieces[0].prog = at(0, 14);
    s.pieces[8].prog = at(2, 16); // đồng đội đứng giữa đường
    const ids = (d: number) => movesFor(s, 0, { dice: [d], natural: [d] }).map((m) => m.pieceId);
    expect(ids(4)).toContain(0); // vượt qua được
    expect(ids(2)).not.toContain(0); // dừng đúng ô đồng đội: không
  });
  it('đồng đội đỗ ở ô ra quân của mình không chặn việc ra quân', () => {
    const s = match();
    s.pieces[8].prog = at(2, MAP.players[0].spawnIndex); // quân của ghế 2 đứng trên ô ra quân của ghế 0
    const spawn = movesFor(s, 0, { dice: [6], natural: [6] }).map((m) => m.pieceId);
    expect(spawn.some((id) => s.pieces[id].seat === 0)).toBe(true);
  });
  it('về đủ 4 quân: bỏ lượt, không điều khiển quân đồng đội, đội chưa thắng', () => {
    const s = match();
    for (let i = 0; i < 3; i++) s.pieces[i].prog = L + i + 3;
    s.pieces[3].prog = L - 1; // còn một nước nữa là đủ
    const r = apply(roll(s, 0, 3), { type: 'move', pieceId: 3 });
    expect(r.events.map((e) => e.type)).toContain('player_completed');
    expect(r.state.status).toBe('playing');
    expect(r.state.finishedSeats).toEqual([0]);
    // ghế 0 đã xong: không bao giờ tới lượt nữa, ghế còn lại vẫn xoay vòng đúng thứ tự
    let st = r.state;
    const rng = makeRng(5);
    const seen: number[] = [];
    for (let n = 0; n < 400 && st.status === 'playing'; n++) {
      if (seen[seen.length - 1] !== st.turn.seat) seen.push(st.turn.seat);
      st = apply(st, chooseAction(st, 'medium', rng)).state;
    }
    expect(seen).not.toContain(0);
    expect(seen.slice(0, 4)).toEqual([1, 2, 3, 1]);
    expect(st.pieces.filter((p) => p.seat === 0).every((p) => p.prog >= L)).toBe(true); // quân của ghế 0 không bị ai điều khiển
  });
  it('người về đủ không đi quân của đồng đội dù đồng đội còn quân', () => {
    const s = match();
    for (let i = 0; i < 4; i++) s.pieces[i].prog = L + i + 2;
    s.finishedSeats = [0];
    s.pieces[8].prog = at(2, 5);
    expect(movesFor(s, 0, { dice: [3], natural: [3] })).toEqual([]);
  });
  it('đội thắng khi đủ 8/8 quân về đích, kể cả người cuối cùng của đội đồng đội', () => {
    const s = match();
    for (let i = 0; i < 4; i++) s.pieces[i].prog = L + i + 2; // ghế 0: xong
    s.finishedSeats = [0];
    for (let i = 8; i < 11; i++) s.pieces[i].prog = L + (i - 8) + 3;
    s.pieces[11].prog = L - 1; // ghế 2 còn một nước
    roll(s, 2, 3);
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
  it('hết giờ: đội đưa nhiều quân về đích hơn thắng, điểm cá nhân không quyết định', () => {
    const s = match();
    s.stats[0].score = 500; // điểm cao nhưng ít quân về đích hơn
    s.pieces[4].prog = L + 3; // ghế 1 có một quân về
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
