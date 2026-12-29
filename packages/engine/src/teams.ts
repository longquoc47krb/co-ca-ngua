// Luật đồng đội 2v2: hai người ngồi đối diện (ghế 0-2, 1-3) là một đội.
import { getMap } from './map';
import { TEAM_ORDER } from '@ccn/content';
import type { MatchState, RuleConfig, Seat } from './types';

export const teamOf = (seat: Seat): 0 | 1 => (seat % 2) as 0 | 1;
export const partnerOf = (seat: Seat): Seat => ((seat + 2) % 4) as Seat;

/** teamId của ghế (null khi không chơi theo đội). Quan hệ đồng đội chỉ dựa vào đây, không dựa vào màu quân. */
export const teamIdOf = (state: { config: Pick<RuleConfig, 'teams'> }, seat: Seat): string | null => (state.config.teams ? TEAM_ORDER[teamOf(seat)] : null);

/** Cùng phe: chính mình, hoặc đồng đội khi chơi 2v2. Đồng đội không đá, không chặn, không trúng kỹ năng/vật phẩm của nhau. */
export const allied = (state: { config: Pick<RuleConfig, 'teams'> }, a: Seat, b: Seat): boolean =>
  a === b || (teamIdOf(state, a) !== null && teamIdOf(state, a) === teamIdOf(state, b));

/** Ghế đã đưa đủ quân vào chuồng. */
export function hasWon(state: MatchState, seat: Seat): boolean {
  const min = getMap(state.mapId).loopLength - 1 + state.config.winMinStep;
  return state.pieces.filter((p) => p.seat === seat).every((p) => p.prog >= min);
}

/** Số quân của đội đã về đích (tối đa 4 mỗi người, 8 mỗi đội). Chỉ quân của chính mình tính cho mình, không chuyển quyền điều khiển. */
export function teamFinishedPieces(state: MatchState, team: 0 | 1): number {
  const min = getMap(state.mapId).loopLength - 1 + state.config.winMinStep;
  return state.pieces.filter((p) => teamOf(p.seat) === team && p.prog >= min).length;
}

/** Điểm của một đội (đá quân và về đích). */
export const teamScore = (state: MatchState, team: 0 | 1): number =>
  state.seats.reduce((t, s) => (teamOf(s.seat) === team ? t + (state.stats[s.seat]?.score ?? 0) : t), 0);

export const TEAM_POINTS = { capture: 10, firstHome: 40, homeStep: 5, minHome: 5 };
/** Điểm cho quân thứ `order` (từ 1) của cả trận về đích: càng sớm càng nhiều. */
export const homePoints = (order: number): number => Math.max(TEAM_POINTS.minHome, TEAM_POINTS.firstHome - TEAM_POINTS.homeStep * (order - 1));
