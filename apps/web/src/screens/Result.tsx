import { useEffect, useState } from 'react';
import { getMap, type Seat } from '@ccn/engine';
import { HorseArt } from '../HorseArt';
import { useLooks } from '../looks';
import { rematchLocal } from '../local';
import { emit } from '../net';
import { leaveLocal } from '../session';
import { setMusic, sfx } from '../sound';
import { useGame } from '../store';
import { THEME } from '../theme';
import { Art, Glyph, SeatBadge, useNow } from '../ui';

const REASONS: Record<string, string> = { 'all-done': 'Mọi người đã về đích', 'first-winner': 'Có người thắng', time: 'Hết giờ', 'last-standing': 'Những người khác đã rời trận' };
// thứ tự bục trên màn hình: nhì, nhất, ba
const PODIUM = [1, 0, 2];

export function Result({ mySeat }: { mySeat: Seat }) {
  const looks = useLooks();
  const result = useGame((s) => s.result)!;
  const match = useGame((s) => s.match)!;
  const pieces = useGame((s) => s.pieces);
  const now = useNow(500);
  const [voted, setVoted] = useState(false);
  const local = useGame((s) => !!s.localSeats);
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const nameOf = (seat: number) => match.seats.find((s) => s.seat === seat)?.name ?? looks[seat].name;
  const myRank = result.ranking.indexOf(mySeat) + 1;
  const won = hotSeat || myRank === 1;
  // thắng: nhạc chiến thắng phát một lần; không thắng: tiếng thua, nhạc trận tiếp tục
  useEffect(() => { if (won) setMusic('victory'); else sfx.lose(); }, [won]);
  const secs = Math.max(0, Math.ceil((result.closesAt - now) / 1000));
  const title = hotSeat ? `${nameOf(result.ranking[0])} thắng!` : myRank === 1 ? 'Chiến thắng!' : myRank ? `Bạn về hạng ${myRank}` : 'Kết thúc trận';
  // chơi chung máy thì nói về người thắng, còn lại nói về mình
  const focus = (hotSeat || !myRank ? result.ranking[0] : mySeat) as Seat;
  const captures = result.scores.find((x) => x.seat === focus)?.captures ?? 0;
  const home = pieces.filter((p) => p.seat === focus && p.prog >= getMap(match.mapId).loopLength).length;

  return (
    <div className={`result ${won ? 'won' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="result-inner">
        <header className="result-head">
          {!hotSeat && myRank === 1 ? (
            <Art from={THEME.assets.victoryArt} frame="victory" className="victory-art"><h2>{title}</h2></Art>
          ) : (
            <>
              {won && <span className="result-crown"><Glyph name="crown" /></span>}
              <h2>{title}</h2>
            </>
          )}
          <p>{REASONS[result.reason] ?? ''}</p>
        </header>

        <div className="podium" aria-hidden>
          <div className="podium-box">
            <Art from={THEME.assets.victoryArt} frame="podium" className="podium-art">
              {PODIUM.map((rank) => <span key={rank} className={`step step-${rank + 1}`}>{rank + 1}</span>)}
            </Art>
            {PODIUM.map((rank) => {
              const seat = result.ranking[rank] as Seat | undefined;
              return seat !== undefined && <span key={rank} className={`rider rider-${rank + 1}`}><HorseArt seat={seat} value={looks[seat].outfit ?? ''} size={256} /></span>;
            })}
          </div>
        </div>

        <div className="result-body">
          <dl className="card stats-rows">
            <div><dt><Glyph name="bolt" /> {hotSeat ? `${nameOf(focus)} đá quân` : 'Đá quân'}</dt><dd>{captures} lần</dd></div>
            <div><dt><Glyph name="flag" /> Về đích</dt><dd>{home}/4</dd></div>
          </dl>
          <ol className="card ranking">
            {result.ranking.map((seat, i) => {
              const sc = result.scores.find((x) => x.seat === seat);
              return (
                <li key={seat} className={seat === mySeat && !hotSeat ? 'me' : ''}>
                  <span className="rk">{i + 1}</span><SeatBadge seat={seat} /> <b>{nameOf(seat)}</b>
                  <span className="muted">đá {sc?.captures ?? 0} · bị đá {sc?.captured ?? 0} · {sc?.sixes ?? 0} lần 6</span>
                </li>
              );
            })}
          </ol>
          {!local && <p className="caption">Seed trận (đối chiếu xúc xắc): <span className="seed">{result.seed}</span></p>}
        </div>

        <div className="result-actions">
          {local ? (
            <>
              <button className="btn primary huge" onClick={rematchLocal}>Đấu lại</button>
              <button className="btn xl" onClick={leaveLocal}>Thoát</button>
            </>
          ) : (
            <>
              <button className="btn primary huge" disabled={voted} onClick={() => { setVoted(true); void emit('room:rematch'); }}>{voted ? 'Đang chờ người khác…' : `Đấu lại (${secs}s)`}</button>
              <button className="btn xl" onClick={() => emit('room:leave')}>Về sảnh</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
