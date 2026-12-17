// Kiểu dữ liệu dùng chung giữa server, bot và client.
import type { RngState } from './rng';

export type Seat = 0 | 1 | 2 | 3;
export const SEATS: Seat[] = [0, 1, 2, 3];
export type Color = 'red' | 'blue' | 'yellow' | 'green';
export const COLORS: Color[] = ['red', 'blue', 'yellow', 'green'];

export type RulePreset = 'chuan-viet' | 'nhanh';

/** Mọi biến thể luật đi qua RuleConfig (mục 2.2) — không rẽ nhánh theo chế độ trong mã. */
export interface RuleConfig {
  preset: RulePreset;
  spawnRolls: number[]; // số xúc xắc cho phép ra quân
  blocking: boolean; // luật chặn (không nhảy qua quân)
  exactHome: boolean; // lên chuồng đúng bậc n+1
  winMinStep: number; // bậc nhỏ nhất được tính khi thắng (Chuẩn: 3, Nhanh: 1)
  turnSeconds: number;
  maxMatchSeconds: number | null;
  stopOnFirstWinner: boolean;
}

export const RULE_PRESETS: Record<RulePreset, RuleConfig> = {
  'chuan-viet': {
    preset: 'chuan-viet',
    spawnRolls: [6],
    blocking: true,
    exactHome: true,
    winMinStep: 3,
    turnSeconds: 20,
    maxMatchSeconds: null,
    stopOnFirstWinner: false,
  },
  nhanh: {
    preset: 'nhanh',
    spawnRolls: [1, 6],
    blocking: false,
    exactHome: false,
    winMinStep: 1,
    turnSeconds: 15,
    maxMatchSeconds: 15 * 60,
    stopOnFirstWinner: false,
  },
};

export type TileType = 'normal' | 'spawn' | 'gate';

export interface TileDef {
  id: string;
  type: TileType;
  next: string[];
  pos: [number, number]; // toạ độ lưới để client dựng cảnh 3D
  owner?: Seat; // chủ của ô xuất quân / cửa chuồng
}

export interface PlayerMapDef {
  spawn: string;
  gate: string;
  home: string[]; // 6 bậc
  homePos: [number, number][];
  yardPos: [number, number][]; // 4 ô chuồng
}

export interface MapDef {
  id: string;
  name: string;
  size: number; // cạnh lưới
  tiles: TileDef[];
  players: Record<Seat, PlayerMapDef>;
  loopLength: number;
}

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
