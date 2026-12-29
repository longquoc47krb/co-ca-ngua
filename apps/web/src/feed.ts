// Áp thông điệp của trận vào store. Nguồn là socket (online) hoặc MatchController trong trình duyệt (offline).
import type { StampedEvent } from '@ccn/engine';
import { enqueue, resetPlayback } from './playback';
import { sfx } from './sound';
import { announceTeamEnding, resetTeamAnnouncer } from './team/announce';
import { clearPings } from './team/pings';
import { canAct, useGame, type MatchEnded, type MatchMeta, type PieceLite, type TurnInfo } from './store';

const set = useGame.setState;
const get = useGame.getState;

export function applySnapshot(view: any, meta?: MatchMeta, conn?: { seat: number; status: string }[]) {
  resetPlayback();
  const pieces: PieceLite[] = view.pieces.map((p: any) => ({ id: p.id, seat: p.seat, prog: p.prog }));
  set({
    pieces, version: view.version, eventSeq: view.eventSeq, diceValue: null, snap: get().snap + 1,
    ...(meta ? { match: meta } : {}),
    ...(conn ? { conn: Object.fromEntries(conn.map((c) => [c.seat, c.status])) } : {}),
  });
  resetTeamAnnouncer();
  clearPings();
}

export function onMatchStarted(m: MatchMeta & { view: any }) {
  const { view, ...meta } = m;
  set({ result: null, log: [], turn: null, banner: null });
  sfx.matchFound();
  applySnapshot(view, meta as MatchMeta, meta.seats.map((x) => ({ seat: x.seat, status: x.status })));
}

let skillWasReady = false;
export function onTurn(t: TurnInfo) {
  set({ turn: t, targeting: null });
  if (t.phase === 'ROLL' && canAct(get(), t.seat)) sfx.turn();
  // kỹ năng vừa sẵn sàng ở lượt của mình (trước đó chưa dùng được)
  if (canAct(get(), t.seat)) { if (t.skill && !skillWasReady) sfx.skillReady(); skillWasReady = !!t.skill; }
}

/** `onGap` được gọi khi mất sự kiện ở giữa (chỉ xảy ra khi online). */
export function onEvents(m: { version: number; events: StampedEvent[] }, onGap?: () => void) {
  const st = get();
  const fresh = m.events.filter((e) => e.seq > st.eventSeq);
  if (fresh.length === 0) return;
  if (fresh[0].seq !== st.eventSeq + 1) { onGap?.(); return; }
  set({ eventSeq: fresh[fresh.length - 1].seq, version: m.version });
  enqueue(fresh);
}

export function onConnection(c: { seat: number; status: string }) {
  set((st) => ({ conn: { ...st.conn, [c.seat]: c.status } }));
}

/** Chờ hoạt ảnh chạy xong mới hiện kết quả; bỏ qua nếu đã rời sang trận khác. */
export function onEnded(e: MatchEnded) {
  const finish = () => {
    if (get().match?.matchId !== e.matchId) return;
    if (get().busy) setTimeout(finish, 200);
    else { set({ result: e, turn: null }); if (get().match?.ruleConfig.teams && e.ranking.length) announceTeamEnding((e.ranking[0] % 2) as 0 | 1); }
  };
  finish();
}
