import { describe, expect, it } from 'vitest';
import { TeamAnnounceTracker, getMap, tileIndex, type GameEvent, type PieceLite, type Seat } from '../src';

const MAP = getMap('san-dinh');
const L = MAP.loopLength;
const at = (seat: Seat, tile: number) => (tile - MAP.players[seat].spawnIndex + L) % L;
const none: readonly PieceLite[] = [];
const cap = (seat: Seat, victimSeat: Seat, fromProg: number): GameEvent => ({ type: 'captured', seat, victimSeat, pieceId: 4, fromProg, streak: 1 });

describe('lời bình 2v2', () => {
  it('quân đầu tiên của mỗi đội về đích: chỉ báo một lần; 7/8: chỉ báo một lần', () => {
    const t = new TeamAnnounceTracker('san-dinh');
    expect(t.observe([], none, [0, 0])).toEqual([]);
    expect(t.observe([], none, [1, 0]).map((a) => [a.id, a.team])).toEqual([['team_first_finish', 0]]);
    expect(t.observe([], none, [2, 1]).map((a) => [a.id, a.team])).toEqual([['team_first_finish', 1]]);
    expect(t.observe([], none, [7, 1]).map((a) => a.id)).toEqual(['team_near_win']);
    expect(t.observe([], none, [7, 1])).toEqual([]);
    expect(t.observe([], none, [8, 1])).toEqual([]);
  });
  it('hoàn thành 4/4', () => {
    const t = new TeamAnnounceTracker('san-dinh');
    const out = t.observe([{ type: 'player_completed', seat: 3, finishedPieces: 4, teamFinished: 4 }], none, [0, 4]);
    expect(out.find((a) => a.id === 'player_completed')).toEqual({ id: 'player_completed', team: 1, seat: 3 });
  });
  it('Đồng Đội Tuyệt Vời: đá quân đang rình đồng đội, không phải quân ở xa', () => {
    const t = new TeamAnnounceTracker('san-dinh');
    // quân đồng đội (ghế 2, đội 0) ở ô vòng 20; kẻ bị đá (ghế 1) đứng ở ô 17 (3 ô phía sau)
    const mate: PieceLite = { id: 8, seat: 2, prog: at(2, 20) };
    const near = t.observe([cap(0, 1, MAP.players[1].spawnIndex === 0 ? 17 : (17 - MAP.players[1].spawnIndex + L) % L)], [mate], [0, 0]);
    expect(near.map((a) => a.id)).toContain('ally_assist');
    const far = new TeamAnnounceTracker('san-dinh').observe([cap(0, 1, (40 - MAP.players[1].spawnIndex + L) % L)], [mate], [0, 0]);
    expect(far.map((a) => a.id)).not.toContain('ally_assist');
    // kẻ bị đá đứng PHÍA TRƯỚC quân đồng đội thì không rình được
    const ahead = new TeamAnnounceTracker('san-dinh').observe([cap(0, 1, (23 - MAP.players[1].spawnIndex + L) % L)], [mate], [0, 0]);
    expect(ahead.map((a) => a.id)).not.toContain('ally_assist');
    expect(tileIndex(MAP, 1, (17 - MAP.players[1].spawnIndex + L) % L)).toBe(17);
  });
  it('Song Hùng Hợp Kích: hai người trong đội đá được đối thủ cùng vòng, một lần mỗi vòng', () => {
    const t = new TeamAnnounceTracker('san-dinh');
    const turn = (round: number): GameEvent => ({ type: 'turn', seat: 0, phase: 'ROLL', round });
    expect(t.observe([turn(1), cap(0, 1, 5)], none, [0, 0]).map((a) => a.id)).not.toContain('team_combo');
    expect(t.observe([cap(0, 1, 6)], none, [0, 0]).map((a) => a.id)).not.toContain('team_combo'); // cùng một người
    expect(t.observe([cap(2, 1, 7)], none, [0, 0]).map((a) => a.id)).toContain('team_combo');
    expect(t.observe([cap(2, 3, 8)], none, [0, 0]).map((a) => a.id)).not.toContain('team_combo');
    expect(t.observe([turn(2), cap(2, 1, 5), cap(0, 3, 5)], none, [0, 0]).map((a) => a.id)).toContain('team_combo');
  });
  it('kết thúc: đội mình thắng hay thua', () => {
    expect(TeamAnnounceTracker.ending(0, 0).id).toBe('team_victory');
    expect(TeamAnnounceTracker.ending(0, 1).id).toBe('team_defeat');
  });
});
