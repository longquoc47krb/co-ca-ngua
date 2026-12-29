// Lời bình riêng cho 2v2. Chỉ phát khi có điều kiện gameplay thực tế (không tạo phần thưởng hay cơ chế mới).
// Hàm thuần: máy khách gọi sau mỗi lô sự kiện, test được không cần giao diện.
import { getMap, tileIndex } from './map';
import { teamOf } from './teams';
import type { GameEvent, Seat } from './types';

export type TeamEventId = 'team_first_finish' | 'ally_assist' | 'team_combo' | 'player_completed' | 'team_near_win' | 'team_victory' | 'team_defeat';
export interface TeamAnnouncement { id: TeamEventId; team: 0 | 1; seat?: Seat }
export interface PieceLite { id: number; seat: Seat; prog: number }
/** Điều kiện kích hoạt (ghi rõ để người chơi hiểu vì sao có lời bình). */
export const TEAM_EVENT_RULES: Record<TeamEventId, string> = {
  team_first_finish: 'Quân đầu tiên của đội về đích',
  ally_assist: 'Đá một quân đối thủ đang đứng 1–6 ô phía sau quân của đồng đội (đang rình họ)',
  team_combo: 'Cả hai người trong đội đá được đối thủ trong cùng một vòng',
  player_completed: 'Một thành viên đưa đủ 4 quân về đích',
  team_near_win: 'Đội có 7/8 quân về đích',
  team_victory: 'Đội mình thắng',
  team_defeat: 'Đội mình thua',
};
export const NEAR_WIN_AT = 7;

export class TeamAnnounceTracker {
  private seenFirst = new Set<number>();
  private seenNear = new Set<number>();
  private round = 0;
  private roundCaptors: Record<number, Set<number>> = { 0: new Set(), 1: new Set() };
  private comboDone = new Set<string>();

  constructor(private mapId: string, private dice: 1 | 2 = 1) {}

  /** Dựng lại sau khi nối lại trận: những mốc đã đạt rồi thì không báo lại. */
  seed(finished: readonly [number, number]) {
    for (const t of [0, 1] as const) {
      if (finished[t] >= 1) this.seenFirst.add(t);
      if (finished[t] >= NEAR_WIN_AT) this.seenNear.add(t);
    }
  }

  /**
   * @param before  vị trí quân trước lô sự kiện này
   * @param finished số quân đã về đích của mỗi đội sau lô sự kiện này
   */
  observe(events: readonly GameEvent[], before: readonly PieceLite[], finished: readonly [number, number]): TeamAnnouncement[] {
    const out: TeamAnnouncement[] = [];
    const map = getMap(this.mapId);
    const L = map.loopLength;
    for (const e of events) {
      if (e.type === 'turn') {
        if (e.round !== this.round) { this.round = e.round; this.roundCaptors = { 0: new Set(), 1: new Set() }; }
      } else if (e.type === 'player_completed') {
        out.push({ id: 'player_completed', team: teamOf(e.seat), seat: e.seat });
      } else if (e.type === 'captured') {
        const team = teamOf(e.seat);
        // đồng đội đang bị quân vừa bị đá rình (đứng 1–6·số xúc xắc ô phía sau)
        const victimTile = tileIndex(map, e.victimSeat, e.fromProg);
        const threatened = e.fromProg >= 0 && e.fromProg < L && before.some((p) => p.seat !== e.seat && teamOf(p.seat) === team && p.prog >= 0 && p.prog < L
          && (() => { const d = (tileIndex(map, p.seat, p.prog) - victimTile + L) % L; return d >= 1 && d <= 6 * this.dice; })());
        if (threatened) out.push({ id: 'ally_assist', team, seat: e.seat });
        const set = this.roundCaptors[team];
        set.add(e.seat);
        const key = `${this.round}:${team}`;
        if (set.size >= 2 && !this.comboDone.has(key)) { this.comboDone.add(key); out.push({ id: 'team_combo', team }); }
      }
    }
    for (const t of [0, 1] as const) {
      if (finished[t] >= 1 && !this.seenFirst.has(t)) { this.seenFirst.add(t); out.push({ id: 'team_first_finish', team: t }); }
      if (finished[t] >= NEAR_WIN_AT && finished[t] < 8 && !this.seenNear.has(t)) { this.seenNear.add(t); out.push({ id: 'team_near_win', team: t }); }
    }
    return out;
  }

  /** Kết thúc trận: lời bình cho đội của người xem (thắng hoặc thua). */
  static ending(winnerTeam: 0 | 1, viewerTeam: 0 | 1): TeamAnnouncement {
    return { id: winnerTeam === viewerTeam ? 'team_victory' : 'team_defeat', team: viewerTeam };
  }
}
