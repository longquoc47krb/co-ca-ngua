// Kiểu dữ liệu dùng chung giữa server, bot và client.
import type { RngState } from './rng';

import type { RuleConfig, Seat } from '@ccn/content';

export type { CharacterDef, ItemDef, ItemRules, MapDef, PlayerMapDef, RuleConfig, RulePreset, Seat, SkillDef, SkillOp, TileDef, TileType } from '@ccn/content';
export { CHARACTERS, ITEMS, ITEM_RULES, RULE_PRESETS, SKILLS } from '@ccn/content';

/** Hiệu ứng đang tồn tại. `turns`: số lần tới lượt chủ quân trước khi hết. */
export interface Effect { kind: 'shield'; pieceId: number; turns: number }

/** Bẫy ẩn trên đường vòng: chỉ chủ bẫy được biết. */
export interface Trap { tile: number; owner: Seat; back: number }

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
  turn: {
    seat: Seat; phase: Phase; dice: number | null; sixes: number; legal: number[];
    /** mặt xúc xắc thật (quyết định được đi thêm lượt), `dice` có thể đã được kỹ năng cộng thêm */
    natural: number | null;
    priorSixes: number;
    skillUsed: boolean;
    itemUsed: boolean;
  };
  /** trận có vật phẩm */
  itemsOn: boolean;
  inventory: Record<number, string[]>;
  /** chỉ số ô đường vòng đang có hộp vật phẩm */
  boxes: number[];
  /** `turnCount` lúc mỗi hộp đã nhặt được sinh lại */
  boxDue: number[];
  traps: Trap[];
  /** RNG riêng cho hộp và vật phẩm — bí mật như `rng` */
  loot: RngState;
  characters: Partial<Record<Seat, string>>;
  /** số lượt của chính mình còn phải chờ trước khi dùng lại kỹ năng */
  cooldowns: Record<number, number>;
  effects: Effect[];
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
  | { type: 'use_skill'; target?: number }
  | { type: 'use_item'; slot: number; target?: number }
  | { type: 'pass' } // không còn quân đi được và không muốn dùng kỹ năng
  | { type: 'forfeit'; seat: Seat } // người rời trận
  | { type: 'timeup' }; // hết giờ trận (chế độ có giới hạn thời gian)

export type GameEvent =
  | { type: 'rolled'; seat: Seat; value: number; sixes: number }
  | { type: 'moved'; seat: Seat; pieceId: number; from: number; to: number; spawn?: boolean; path: number[] }
  | { type: 'captured'; seat: Seat; victimSeat: Seat; pieceId: number; fromProg: number }
  | { type: 'entered_home'; seat: Seat; pieceId: number; step: number }
  | { type: 'no_moves'; seat: Seat; value: number }
  | { type: 'skill_used'; seat: Seat; skillId: string; target?: number }
  | { type: 'die_changed'; seat: Seat; from: number; to: number }
  | { type: 'shielded'; seat: Seat; pieceId: number }
  | { type: 'shield_ended'; pieceId: number }
  | { type: 'pushed'; seat: Seat; pieceId: number; from: number; to: number; path: number[] }
  | { type: 'item_gained'; seat: Seat; itemId: string | null; tile: number }
  | { type: 'item_used'; seat: Seat; itemId: string | null; target?: number }
  | { type: 'box_spawned'; tile: number }
  | { type: 'trap_placed'; seat: Seat; tile: number }
  | { type: 'trap_triggered'; seat: Seat; owner: Seat; pieceId: number; from: number; to: number; path: number[] }
  | { type: 'hidden' } // thay cho sự kiện người xem không được biết, để số thứ tự vẫn liền
  | { type: 'extra_turn'; seat: Seat }
  | { type: 'triple_six'; seat: Seat }
  | { type: 'turn'; seat: Seat; phase: Phase; round: number }
  | { type: 'finished'; seat: Seat; rank: number }
  | { type: 'match_ended'; reason: NonNullable<MatchState['endReason']>; ranking: Seat[] };

export type StampedEvent = GameEvent & { seq: number };

/** Những gì một người xem được biết: không RNG, không bẫy và túi đồ của người khác. */
export type PlayerView = Omit<MatchState, 'rng' | 'loot'> & { viewer: Seat | 'spectator' };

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
