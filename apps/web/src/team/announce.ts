// Lời bình riêng của 2v2. Engine (TeamAnnounceTracker) quyết định khi nào phát; ở đây chỉ xếp hàng và trình diễn.
import { TeamAnnounceTracker, getMap, type GameEvent, type TeamAnnouncement } from '@ccn/engine';
import { create } from 'zustand';
import { assetsReady } from '../assets';
import { hasAsset, playClip, preloadPack } from '../sound';
import { mySeatOf, useGame } from '../store';
import { TEAM_ASSETS } from '@ccn/engine';

export interface ShownAnnouncement extends TeamAnnouncement { key: number; sub?: string }
export const useTeamAnnounce = create<{ current: ShownAnnouncement | null }>(() => ({ current: null }));
export const TEAM_ANNOUNCE_MS = 2600;
const MAX_QUEUE = 3;

let tracker: TeamAnnounceTracker | null = null;
let queue: ShownAnnouncement[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let keyN = 0;

function finishedNow(): [number, number] {
  const st = useGame.getState();
  const n: [number, number] = [0, 0];
  if (!st.match) return n;
  const min = getMap(st.match.mapId).loopLength - 1 + st.match.ruleConfig.winMinStep;
  for (const p of st.pieces) if (p.prog >= min) n[p.seat % 2] += 1;
  return n;
}

/** Gọi khi vào trận hoặc nối lại: dựng bộ theo dõi theo trạng thái hiện tại (mốc đã qua không báo lại). */
export function resetTeamAnnouncer() {
  clearTimeout(timer);
  queue = [];
  useTeamAnnounce.setState({ current: null });
  const m = useGame.getState().match;
  if (!m?.ruleConfig.teams) { tracker = null; return; }
  tracker = new TeamAnnounceTracker(m.mapId, m.ruleConfig.dice);
  tracker.seed(finishedNow());
  void assetsReady().then(() => { if (hasAsset(TEAM_ASSETS.announcerSfx)) void preloadPack('team_announcer_sfx'); });
}

/** Đội nào của người xem: null nếu là khán giả hoặc chơi chung máy (xem cả hai đội). */
function viewerTeam(): 0 | 1 | null {
  const st = useGame.getState();
  if ((st.localSeats?.length ?? 0) > 1) return null;
  const seat = mySeatOf(st);
  return seat === null ? null : ((seat % 2) as 0 | 1);
}

/** Sự kiện của đội mình thì báo hết; đội đối thủ chỉ báo khi họ sắp thắng. */
const relevant = (a: TeamAnnouncement, mine: 0 | 1 | null) => mine === null || a.team === mine || a.id === 'team_near_win';

export function submitTeamAnnouncement(a: TeamAnnouncement) {
  const st = useGame.getState();
  if (!relevant(a, viewerTeam())) return;
  const sub = a.seat !== undefined ? st.match?.seats.find((s) => s.seat === a.seat)?.name : undefined;
  const item: ShownAnnouncement = { ...a, key: ++keyN, sub };
  queue.push(item);
  if (queue.length > MAX_QUEUE) queue = queue.filter((q) => q.id === 'team_victory' || q.id === 'team_defeat' || q === item).slice(-MAX_QUEUE);
  if (!useTeamAnnounce.getState().current) next();
}

function next() {
  const a = queue.shift();
  if (!a) { useTeamAnnounce.setState({ current: null }); return; }
  useTeamAnnounce.setState({ current: a });
  if (hasAsset(TEAM_ASSETS.announcerSfx)) playClip('team_announcer_sfx', a.id);
  clearTimeout(timer);
  timer = setTimeout(next, queue.length ? 1500 : TEAM_ANNOUNCE_MS);
}

/** Gọi sau khi hoạt ảnh của từng sự kiện chạy xong (vị trí quân đã cập nhật). */
export function observeTeamEvent(ev: GameEvent) {
  if (!tracker) return;
  const st = useGame.getState();
  for (const a of tracker.observe([ev], st.pieces, finishedNow())) submitTeamAnnouncement(a);
}

export function announceTeamEnding(winnerTeam: 0 | 1) {
  const mine = viewerTeam();
  submitTeamAnnouncement(TeamAnnounceTracker.ending(winnerTeam, mine ?? winnerTeam));
}
