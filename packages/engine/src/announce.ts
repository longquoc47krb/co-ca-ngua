// Lời bình trận (đá liên tiếp, trả thù, về đích…): chỉ đọc kết quả engine vừa tính rồi chèn sự kiện `announce`.
// Không đổi luật, không cho thêm gì. Nằm trong engine để mọi client nhận đúng một lời bình và nối lại không phát lại.
import { ANNOUNCER, comboId, type AnnounceId } from '@ccn/content';
import { getMap } from './map';
import type { AnnounceMemory, GameEvent, MatchState, Seat } from './types';

export const emptyAnnounceMemory = (): AnnounceMemory => ({ firstKick: false, firstFinish: false, spree: {}, grudges: {}, track: {} });

export const cloneAnnounceMemory = (m: AnnounceMemory): AnnounceMemory => ({
  ...m, spree: { ...m.spree }, track: { ...m.track },
  grudges: Object.fromEntries(Object.entries(m.grudges).map(([k, v]) => [k, v.map((g) => ({ ...g }))])),
});

/** `state` là trạng thái SAU hành động; `turnSeat` là ghế đang đi lúc hành động bắt đầu. Sửa `state.announce`, trả về dãy sự kiện đã chèn lời bình. */
export function announce(state: MatchState, turnSeat: Seat, events: GameEvent[]): GameEvent[] {
  const m = state.announce, rules = ANNOUNCER.rules;
  const L = getMap(state.mapId).loopLength;
  const onTrack = (seat: number) => state.pieces.filter((p) => p.seat === seat && p.prog >= 0 && p.prog < L).length;
  // cú đá cuối cùng vào mỗi ghế trong hành động này: chỉ cú đó mới có thể là cú quét sạch
  const lastHit = new Map<Seat, GameEvent>();
  for (const e of events) if (e.type === 'captured') lastHit.set(e.victimSeat, e);

  const out: GameEvent[] = [];
  let turn = turnSeat;
  for (const e of events) {
    out.push(e);
    if (e.type === 'turn' && e.seat !== turn) {
      // hết lượt cá nhân của `turn`: cơ hội trả thù vơi đi một lượt
      m.grudges[turn] = (m.grudges[turn] ?? []).map((g) => ({ ...g, left: g.left - 1 })).filter((g) => g.left > 0);
      turn = e.seat;
      for (const s of state.seats) m.track[s.seat] = onTrack(s.seat);
    } else if (e.type === 'captured') {
      const ids: AnnounceId[] = [];
      const combo = comboId(e.streak);
      if (combo) ids.push(combo);
      if (!m.firstKick) { m.firstKick = true; ids.push('first_kick'); }
      const grudge = (m.grudges[e.seat] ?? []).findIndex((g) => g.by === e.victimSeat);
      if (grudge >= 0) { m.grudges[e.seat].splice(grudge, 1); ids.push('revenge'); }
      if ((m.spree[e.victimSeat] ?? 0) >= rules.shutdownStreak) ids.push('shutdown');
      m.spree[e.victimSeat] = 0;
      m.spree[e.seat] = (m.spree[e.seat] ?? 0) + 1;
      (m.grudges[e.victimSeat] ??= []).push({ by: e.seat, left: rules.revengeTurns });
      if (e.fromProg >= 0 && L - 1 - e.fromProg <= rules.dreamDistance) ids.push('dream_crusher');
      if (lastHit.get(e.victimSeat) === e && (m.track[e.victimSeat] ?? 0) >= 2 && onTrack(e.victimSeat) === 0) ids.push('wipeout');
      if (ids.length) out.push({ type: 'announce', seat: e.seat, ids, streak: e.streak, victimSeat: e.victimSeat });
    } else if (e.type === 'kick_blocked' || e.type === 'counter_strike' || e.type === 'phantom_relocated') {
      out.push({ type: 'announce', seat: e.seat, ids: ['not_today'] });
    } else if (e.type === 'entered_home' && !m.firstFinish) {
      m.firstFinish = true;
      out.push({ type: 'announce', seat: e.seat, ids: ['first_finish'] });
    } else if (e.type === 'match_ended' && e.ranking.length) {
      out.push({ type: 'announce', seat: e.ranking[0], ids: ['victory'] });
    }
  }
  return out;
}
