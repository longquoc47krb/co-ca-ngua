// Kiểu dữ liệu dùng chung giữa server, bot và client.
import type { RngState } from './rng';

import type { RuleConfig, Seat } from '@ccn/content';

export type { MapDef, PlayerMapDef, RuleConfig, RulePreset, Seat, TileDef, TileType } from '@ccn/content';
export { RULE_PRESETS } from '@ccn/content';

export const SEATS: Seat[] = [0, 1, 2, 3];
export type Color = 'red' | 'blue' | 'yellow' | 'green';
export const COLORS: Color[] = ['red', 'blue', 'yellow', 'green'];

/** prog: -1 = trong chuồng; 0..loopLength-1 = trên đường vòng (0 = ô xuất quân, loop-1 = cửa chuồng); loop..loop+5 = bậc 1..6 */
export interface Piece {
  id: number; // seat*4 + k
  seat: Seat;
  prog: number;
}

export type Phase = 'ROLL' | 'MOVE';

export interface SeatInfo {
  seat: Seat;
  color: Color;
  active: boolean;
}

export interface MatchState {
  version: number;
  eventSeq: number;
  mapId: string;
  config: RuleConfig;
  seats: SeatInfo[];
  pieces: Piece[];
  turn: { seat: Seat; phase: Phase; dice: number | null; sixes: number; legal: number[] };
  round: number;
  turnCount: number;
  moveCount: number;
  ranking: Seat[];
  status: 'playing' | 'finished';
  endReason?: 'all-done' | 'first-winner' | 'time' | 'last-standing';
  left: Seat[]; // ghế đã rời trận / bị loại
  rng: RngState;
  stats: Record<number, { captures: number; captured: number; sixes: number; distance: number }>;
}

export type Action =
  | { type: 'roll' }
  | { type: 'move'; pieceId: number }
  | { type: 'forfeit'; seat: Seat } // người rời trận
  | { type: 'timeup' }; // hết giờ trận (chế độ có giới hạn thời gian)

export type GameEvent =
  | { type: 'rolled'; seat: Seat; value: number; sixes: number }
  | { type: 'moved'; seat: Seat; pieceId: number; from: number; to: number; spawn?: boolean; path: number[] }
  | { type: 'captured'; seat: Seat; victimSeat: Seat; pieceId: number; fromProg: number }
  | { type: 'entered_home'; seat: Seat; pieceId: number; step: number }
  | { type: 'no_moves'; seat: Seat; value: number }
  | { type: 'extra_turn'; seat: Seat }
  | { type: 'triple_six'; seat: Seat }
  | { type: 'turn'; seat: Seat; phase: Phase; round: number }
  | { type: 'finished'; seat: Seat; rank: number }
  | { type: 'match_ended'; reason: NonNullable<MatchState['endReason']>; ranking: Seat[] };

export type StampedEvent = GameEvent & { seq: number };

/** Chế độ hiện tại không có thông tin ẩn; PlayerView vẫn tồn tại để V3 (bẫy ẩn) không phải đổi API. */
export type PlayerView = Omit<MatchState, 'rng'> & { viewer: Seat | 'spectator' };

export interface ApplyResult {
  state: MatchState;
  events: GameEvent[];
}

export class IllegalActionError extends Error {
  constructor(
    public code: 'NOT_YOUR_TURN' | 'WRONG_PHASE' | 'ILLEGAL_ACTION' | 'MATCH_FINISHED',
    message?: string,
  ) {
    super(message ?? code);
  }
}
