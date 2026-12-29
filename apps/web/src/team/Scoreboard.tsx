// Bảng điểm hai đội phía trên bàn cờ: THIÊN LONG n/8 — VS — n/8 HỎA PHƯỢNG. Số liệu lấy từ vị trí quân (engine đã chốt).
import { getMap } from '@ccn/engine';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../store';
import { useTeamNames } from '../ui';
import { TeamEmblem, TeamSprite, useTeamLook } from './art';

export const TEAM_GOAL = 8;

/** Số quân về đích của mỗi đội (cùng tiêu chí với engine: prog ≥ loopLength-1+winMinStep). */
export function useTeamFinished(): [number, number] {
  const match = useGame((s) => s.match);
  const pieces = useGame((s) => s.pieces);
  if (!match) return [0, 0];
  const min = getMap(match.mapId).loopLength - 1 + match.ruleConfig.winMinStep;
  const n: [number, number] = [0, 0];
  for (const p of pieces) if (p.prog >= min) n[p.seat % 2] += 1;
  return n;
}

function Side({ team, n, active, pulse, name }: { team: 0 | 1; n: number; active: boolean; pulse: number; name: string }) {
  const { def, art } = useTeamLook(team);
  const done = n >= TEAM_GOAL;
  return (
    <div className={`sb-side t${team} ${active ? 'active' : ''} ${done ? 'done' : ''}`} style={{ ['--team' as string]: def.color }} aria-label={`${name}: ${n} trên ${TEAM_GOAL} quân về đích${active ? ', đang tới lượt' : ''}`}>
      <TeamSprite atlas="scoreboard" frame={`side_${art}`} className="sb-plate" />
      <div className="sb-body">
        <TeamEmblem team={team} className="sb-emblem" width={30} />
        <span className="sb-name">{name}</span>
        <b className="sb-count" key={n}>{n}<small>/{TEAM_GOAL}</small></b>
        {active && <TeamSprite atlas="scoreboard" frame="turn_marker" className="sb-turn" width={18}><i className="sb-turn-fb" /></TeamSprite>}
        {pulse > 0 && <span key={pulse} className="sb-plus"><TeamSprite atlas="particles" frame={`plus_one_${art}`} width={44}>+1</TeamSprite></span>}
      </div>
      <div className="sb-bar" role="meter" aria-valuemin={0} aria-valuemax={TEAM_GOAL} aria-valuenow={n}>
        <TeamSprite atlas="scoreboard" frame="bar_track" className="sb-track"><i className="sb-track-fb" /></TeamSprite>
        <span className="sb-fill" style={{ clipPath: `inset(0 ${100 - (n / TEAM_GOAL) * 100}% 0 0)` }}>
          <TeamSprite atlas="scoreboard" frame={`bar_fill_${art}`} className="sb-fillart"><i className="sb-fill-fb" /></TeamSprite>
        </span>
      </div>
      {done && <em className="sb-done">HOÀN THÀNH</em>}
    </div>
  );
}

export function Scoreboard() {
  const names = useTeamNames();
  const [a, b] = useTeamFinished();
  const turnSeat = useGame((s) => s.turn?.seat);
  const prev = useRef<[number, number]>([a, b]);
  const [pulse, setPulse] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const was = prev.current;
    prev.current = [a, b];
    if (a > was[0] || b > was[1]) setPulse((p) => [a > was[0] ? p[0] + 1 : p[0], b > was[1] ? p[1] + 1 : p[1]]);
  }, [a, b]);
  return (
    <div className="scoreboard" role="group" aria-label="Bảng điểm hai đội">
      <Side team={0} n={a} name={names[0]} active={turnSeat !== undefined && turnSeat % 2 === 0} pulse={pulse[0]} />
      <TeamSprite atlas="scoreboard" frame="vs" className="sb-vs" width={40}><b className="sb-vs-fb">VS</b></TeamSprite>
      <Side team={1} n={b} name={names[1]} active={turnSeat !== undefined && turnSeat % 2 === 1} pulse={pulse[1]} />
    </div>
  );
}
