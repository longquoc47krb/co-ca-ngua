import { useEffect, useState } from 'react';
import { getMap, type Seat } from '@ccn/engine';
import { HorseArt } from '../HorseArt';
import { useImage } from '../assets';
import { useLooks } from '../looks';
import { rematchLocal } from '../local';
import { emit } from '../net';
import { leaveLocal } from '../session';
import { musicPackOf } from '../arena';
import { setMusic, sfx } from '../sound';
import { useGame } from '../store';
import { THEME } from '../theme';
import { teamLook, useVictoryBg } from '../team/art';
import { Art, Glyph, SeatBadge, TeamBadge, useTeamNames, useNow } from '../ui';

const REASONS: Record<string, string> = { 'all-done': 'Mọi người đã về đích', 'first-winner': 'Có người thắng', time: 'Hết giờ', 'top-home': 'Đã có quân lên bậc chuồng 6', 'last-standing': 'Những người khác đã rời trận' };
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
  const teams = !!match.ruleConfig.teams;
  const TEAM_NAME = useTeamNames();
  // 2v2: ghế đứng đầu bảng thuộc đội thắng
  const winTeam = result.ranking[0] % 2;
  const won = hotSeat || (teams ? mySeat % 2 === winTeam : myRank === 1);
  const teamArt = useImage(THEME.assets.teamVictory);
  const winners = match.seats.filter((s) => s.seat % 2 === winTeam).map((s) => nameOf(s.seat));
  const doneMin = getMap(match.mapId).loopLength - 1 + match.ruleConfig.winMinStep;
  const doneOf = (seat: number) => pieces.filter((p) => p.seat === seat && p.prog >= doneMin).length;
  const teamDone = (t: number) => pieces.filter((p) => p.seat % 2 === t && p.prog >= doneMin).length;
  const teamPoints = (t: number) => result.scores.reduce((n, x) => (x.seat % 2 === t ? n + (x.score ?? 0) : n), 0);
  // thắng: nhạc chiến thắng phát một lần; không thắng: tiếng thua, nhạc trận tiếp tục
  useEffect(() => { if (won) setMusic('victory', musicPackOf(match.arena)); else sfx.lose(); }, [won]);
  const secs = Math.max(0, Math.ceil((result.closesAt - now) / 1000));
  const title = teams ? `${TEAM_NAME[winTeam]} thắng!` : hotSeat ? `${nameOf(result.ranking[0])} thắng!` : myRank === 1 ? 'Chiến thắng!' : myRank ? `Bạn về hạng ${myRank}` : 'Kết thúc trận';
  // chơi chung máy thì nói về người thắng, còn lại nói về mình
  const focus = (hotSeat || !myRank ? result.ranking[0] : mySeat) as Seat;
  const captures = result.scores.find((x) => x.seat === focus)?.captures ?? 0;
  const home = pieces.filter((p) => p.seat === focus && p.prog >= getMap(match.mapId).loopLength).length;

  const bg = useVictoryBg(teamLook(winTeam, match.teamEmblems).art);
  return (
    <div className={`result ${won ? 'won' : ''} ${teams && teamArt ? 'team-result' : ''} ${teams && bg ? 'has-bg' : ''}`} role="dialog" aria-modal="true" aria-label={title}
      style={teams && bg ? { backgroundImage: `linear-gradient(180deg, rgba(5,10,18,.55), rgba(5,10,18,.8)), url(${bg})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
      <div className="result-inner">
        <header className="result-head">
          {teams && teamArt ? (
            <div className="team-win">
              <div className="team-win-art" style={{ backgroundImage: `url(${teamArt})` }} aria-hidden />
              <div className="team-win-text">
                <TeamBadge seat={winTeam} size={52} />
                <h2>{title}</h2>
                <b>{winners.join(' & ')}</b>
              </div>
            </div>
          ) : !teams && !hotSeat && myRank === 1 ? (
            <Art from={THEME.assets.victoryArt} frame="victory" className="victory-art"><h2>{title}</h2></Art>
          ) : (
            <>
              {won && <span className="result-crown"><Glyph name="crown" /></span>}
              <h2>{title}</h2>
            </>
          )}
          <p>{teams ? `${TEAM_NAME[0]} ${teamDone(0)}/8 quân · ${teamPoints(0)} điểm — ${TEAM_NAME[1]} ${teamDone(1)}/8 quân · ${teamPoints(1)} điểm` : REASONS[result.reason] ?? ''}</p>
        </header>

        {!(teams && teamArt) && <div className="podium" aria-hidden>
          <div className="podium-box">
            <Art from={THEME.assets.victoryArt} frame="podium" className="podium-art">
              {PODIUM.map((rank) => <span key={rank} className={`step step-${rank + 1}`}>{rank + 1}</span>)}
            </Art>
            {PODIUM.map((rank) => {
              const seat = result.ranking[rank] as Seat | undefined;
              return seat !== undefined && <span key={rank} className={`rider rider-${rank + 1}`}><HorseArt seat={seat} value={looks[seat].outfit ?? ''} size={256} /></span>;
            })}
          </div>
        </div>}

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
                  <span className="rk">{teams ? (seat % 2 === winTeam ? 1 : 2) : i + 1}</span><SeatBadge seat={seat} /> <b>{nameOf(seat)}</b>{teams && <span className="team-score"><TeamBadge seat={seat} size={18} /> {doneOf(seat)}/4 về đích · {sc?.score ?? 0}đ</span>}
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
