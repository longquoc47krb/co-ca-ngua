import type { AnnounceId } from '@ccn/content';
// Kiểu dữ liệu dùng chung giữa server, bot và client.
import type { RngState } from './rng';

import type { RuleConfig, Seat } from '@ccn/content';

export type { CharacterDef, ItemDef, MapDef, PlayerMapDef, RuleConfig, RulePreset, Seat, SkillDef, SkillOp, TileDef, TileType } from '@ccn/content';
export { CHARACTERS, ENERGY, STATUSES, STATUS_RULES, ITEMS, ITEM_CONFIG, RULE_PRESETS, SKILLS } from '@ccn/content';

/** Hiệu ứng đang tồn tại. `turns`: số lần tới lượt chủ quân trước khi hết. */
export interface Effect { kind: string; pieceId: number; turns: number; /** mức độ, với trạng thái xếp chồng kiểu `add` */ amount?: number }

/** Ô vật phẩm cố định. AVAILABLE: nhặt được; CLAIMED: đã có người nhận, đang chọn; RESPAWNING: chờ hồi (tới `readyRound`); DISABLED: tắt. */
export type ItemTileStatus = 'AVAILABLE' | 'CLAIMED' | 'RESPAWNING' | 'DISABLED';
export interface ItemTile { tile: number; status: ItemTileStatus; readyRound?: number }

/** Lựa chọn 1 trong N sau khi nhặt (hoặc từ hỗ trợ Pity). Chỉ chủ lượt thấy `choices`. */
export interface Draft {
  id: string; // mã giao dịch: tạo một lần, chọn một lần
  seat: Seat;
  source: 'pickup' | 'pity';
  tile: number | null;
  choices: string[];
  /** tự chọn khi hết giờ: lựa chọn đầu tiên (nếu túi đầy thì bỏ qua, giữ nguyên túi) */
  autoPick: string | null;
  seconds: number;
  /** viên xúc xắc vừa đi khi nhặt, để tiếp tục lượt sau khi chọn xong */
  resume: { die?: number } | null;
}

/** Bộ đếm hỗ trợ của từng ghế (Pity). Chỉ tính lượt cá nhân hoàn chỉnh. */
export interface PityState {
  turnsWithoutItem: number;
  capturedStreak: number;
  turnsWithoutSpawn: number;
  points: number;
  lastCompensationRound: number;
  /** có bị đá kể từ cuối lượt trước không */
  capturedSince: boolean;
}

/** Bẫy ẩn trên đường vòng: chỉ chủ bẫy được biết. */
/** Chướng ngại công khai: quân đối thủ không đi qua hay dừng ở ô này được. */
export interface Barrier { tile: number; owner: Seat; expires: number }
export interface Trap { tile: number; owner: Seat; back: number; /** quân đi ngang qua cũng dính, không chỉ dừng đúng ô */ onPass?: boolean; /** vòng cuối cùng bẫy còn hiệu lực */ expires: number }

/** Vùng cấm công khai trên đường đua chung (Mộc): quân đối thủ dừng trong vùng bị kéo lùi, rồi vùng biến mất. */
export interface Zone { drainPercent?: number; tiles: number[]; owner: Seat; cost: number; /** số lần tới lượt chủ vùng trước khi hết */ turns: number }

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
  /** CHỈ chế độ thử nghiệm: ép kết quả xúc xắc của một ghế (đặt qua MatchController.sandboxEdit) */
  forcedDice?: { seat: number; values: number[]; sticky: boolean } | null;
  /** 2v2: đội thắng khi trận kết thúc */
  winnerTeam?: 0 | 1;
  /** 2v2: các ghế đã về đủ quân (bị bỏ qua lượt); khác `ranking` vì đội chưa kết thúc */
  finishedSeats?: Seat[];
  /** 2v2: số quân cả trận đã về đích (tính điểm về sớm) */
  homeCount?: number;
  version: number;
  eventSeq: number;
  mapId: string;
  config: RuleConfig;
  seats: SeatInfo[];
  pieces: Piece[];
  turn: {
    seat: Seat; phase: Phase;
    /** số còn chưa dùng (có thể đã được kỹ năng cộng thêm) */
    dice: number[] | null;
    /** số lần được thêm lượt liên tiếp tính tới lần tung này */
    chain: number;
    /** các nước đi được, và danh sách quân của chúng */
    moves: MoveOption[];
    legal: number[];
    /** mặt xúc xắc thật (quyết định thêm lượt) */
    natural: number[] | null;
    priorChain: number;
    /** số lần tung lại liên tiếp vì ra mặt đặc biệt (6/1, đôi, cặp 1-6) mà không có nước đi */
    retries: number;
    /** lần tung này đã đá được quân: tung thêm, không tính vào chuỗi ba lần */
    bonus: boolean;
    /** nước sắp đi là đi lùi */
    reverse: boolean;
    skillUsed: boolean;
    /** xúc xắc đã được kỹ năng chỉnh ±1 */
    adjusted: boolean;
    /** ±1 đã chọn trước khi tung, áp dụng cho lần tung kế tiếp (Phong) */
    pendingDelta?: number;
    /** Phong Hành đã chọn: quân này, sau nước đi thường, tiến thêm `extra` ô */
    stride?: { pieceId: number; extra: number; capture?: boolean };
    /** quân được đi xuyên quân cản và chướng ngại trong lượt này ('all' = mọi quân của ghế) */
    ghost?: number[] | 'all';
    /** Song Mệnh: hai kết quả đã tung, chờ chọn một (mọi người đều thấy) */
    fate?: number[][];
    /** lượt chính (false = lượt tung thưởng) */
    main: boolean;
    /** nhóm hiệu ứng đã dùng trong lượt chính này (kỹ năng + vật phẩm không cộng dồn cùng nhóm) */
    used: string[];
    /** số vật phẩm đã nhận trong lượt cá nhân này (giữ qua các lượt thêm) */
    pickups: number;
    /** số quân đã đá trong lượt cá nhân này (giữ qua các lượt thêm), để tính thưởng đá liên tiếp */
    captures: number;
    /** số vật phẩm đã mua ở cửa hàng trong lượt cá nhân này */
    buys?: number;
    /** id vật phẩm đã dùng trong lượt cá nhân này (giữ qua các lượt thêm) */
    itemsUsed?: string[];
  };
  /** trận có vật phẩm */
  itemsOn: boolean;
  inventory: Record<number, string[]>;
  /** các ô vật phẩm cố định đối xứng và trạng thái của chúng */
  itemTiles: ItemTile[];
  /** số lần mỗi ghế đã dùng từng vật phẩm trong trận (cho `usesPerMatch`) */
  itemUses?: Record<number, Record<string, number>>;
  /** lựa chọn đang chờ; trận dừng ở đây cho tới khi chọn xong hoặc hết giờ */
  draft: Draft | null;
  draftSeq: number;
  pity: Record<number, PityState>;
  /** tiến độ (0–100) cuối các lượt cá nhân gần nhất, để chống khai thác tụt hạng */
  progressHistory: Record<number, number[]>;
  traps: Trap[];
  barriers: Barrier[];
  /** chỗ đứng của 4 quân mỗi ghế ở đầu các lượt gần nhất của chính ghế đó (mới nhất trước) */
  hist: Record<number, number[][]>;
  zones: Zone[];
  /** cổng chuồng đã mở (`config.homeGate`): ghế không có mặt ở đây là còn khóa */
  gates?: Partial<Record<Seat, { pieceId: number; turn: number }>>;
  /** RNG riêng cho hộp và vật phẩm — bí mật như `rng` */
  loot: RngState;
  characters: Partial<Record<Seat, string>>;
  /** kỹ năng thử nghiệm thay thế theo ghế (rỗng khi chơi thường) */
  skillOverrides?: Partial<Record<Seat, string>>;
  /** số lượt của chính mình còn phải chờ trước khi dùng lại kỹ năng */
  cooldowns: Record<number, number>;
  /** quân vừa bị đóng băng ở lần dùng kỹ năng trước của từng ghế (chống khóa lặp một quân) */
  lastFrozen: Record<number, number | null>;
  /** năng lượng của từng ghế (công khai) */
  energy: Record<number, number>;
  effects: Effect[];
  /** giảm dần khống chế cứng: tới `until` (turnCount) ghế này miễn nhiễm khống chế cứng khác */
  ccDr: Record<number, { until: number }>;
  /** trí nhớ cho lời bình trận (chỉ trình diễn, không ảnh hưởng luật) */
  announce: AnnounceMemory;
  round: number;
  turnCount: number;
  moveCount: number;
  ranking: Seat[];
  status: 'playing' | 'finished';
  endReason?: 'all-done' | 'first-winner' | 'time' | 'last-standing' | 'top-home';
  left: Seat[]; // ghế đã rời trận / bị loại
  rng: RngState;
  stats: Record<number, { captures: number; captured: number; sixes: number; distance: number; /** điểm đội (2v2) */ score?: number }>;
  /** cửa hàng: số món mỗi ghế đã mua và vòng của lần mua gần nhất (giá tăng dần, có hồi chờ) */
  shop?: Record<number, { count: number; last: number }>;
}

export interface AnnounceMemory {
  firstKick: boolean;
  firstFinish: boolean;
  /** số quân đã đá kể từ lần gần nhất bị đá, theo ghế (cộng dồn qua các lượt) */
  spree: Record<number, number>;
  /** mỗi lần bị đá: ai đá và còn mấy lượt của mình để trả thù */
  grudges: Record<number, { by: Seat; left: number }[]>;
  /** số quân trên đường đua của mỗi ghế lúc bắt đầu lượt hiện tại */
  track: Record<number, number>;
}

/** `die`: dùng một viên theo chỉ số; bỏ trống = dùng hết số còn lại (tổng). */
export interface MoveOption { pieceId: number; die?: number }

export type Action =
  | { type: 'roll' }
  | { type: 'move'; pieceId: number; die?: number }
  | { type: 'use_skill'; target?: number; target2?: number }
  | { type: 'use_item'; slot: number; target?: number; target2?: number }
  | { type: 'buy_item'; itemId: string }
  | { type: 'discard_item'; slot: number }
  | { type: 'draft_pick'; draftId: string; itemId: string | null; replaceSlot?: number } // itemId null = bỏ qua (chỉ khi túi đầy)
  | { type: 'draft_timeout'; draftId: string }
  | { type: 'pick_fate'; index: number } // chọn một trong hai kết quả của Song Mệnh
  | { type: 'pass' } // không còn quân đi được và không muốn dùng kỹ năng
  | { type: 'forfeit'; seat: Seat } // người rời trận
  | { type: 'timeup' }; // hết giờ trận (chế độ có giới hạn thời gian)

export type GameEvent =
  | { type: 'rolled'; seat: Seat; values: number[]; chain: number }
  | { type: 'moved'; seat: Seat; pieceId: number; from: number; to: number; spawn?: boolean; path: number[]; /** dash: Hỏa lao tới; stride: đoạn đi thêm của Phong; rewind: quay về chỗ cũ */ kind?: 'dash' | 'stride' | 'rewind' }
  | { type: 'captured'; seat: Seat; victimSeat: Seat; pieceId: number; fromProg: number; /** quân thứ mấy bị ghế này đá trong lượt (1 = đầu tiên) */ streak: number }
  /** khiên đỡ cú đá: không quân nào về chuồng */
  | { type: 'kick_blocked'; seat: Seat; attacker: Seat; pieceId: number }
  /** lời bình đi ngay sau sự kiện gây ra nó; `ids` là mọi danh hiệu đạt được cùng lúc */
  | { type: 'announce'; seat: Seat; ids: AnnounceId[]; streak?: number; victimSeat?: Seat }
  | { type: 'entered_home'; seat: Seat; pieceId: number; step: number }
  | { type: 'no_moves'; seat: Seat; values: number[]; partial?: boolean }
  | { type: 'skill_used'; seat: Seat; skillId: string; target?: number }
  | { type: 'die_changed'; seat: Seat; from: number[]; to: number[] }
  | { type: 'shielded'; seat: Seat; pieceId: number }
  | { type: 'shield_ended'; pieceId: number }
  | { type: 'pushed'; seat: Seat; pieceId: number; from: number; to: number; path: number[] }
  | { type: 'item_gained'; seat: Seat; itemId: string | null; tile: number }
  | { type: 'item_used'; seat: Seat; itemId: string | null; target?: number }
  | { type: 'swapped'; seat: Seat; pieceId: number; from: number; to: number; otherId: number; otherFrom: number; otherTo: number }
  | { type: 'slept'; seat: Seat; pieceId: number }
  | { type: 'woke'; pieceId: number }
  | { type: 'item_tile_spawned'; tile: number }
  | { type: 'item_tile_claimed'; seat: Seat; tile: number }
  /** ô vật phẩm đã nhận chuyển sang ô ngẫu nhiên khác trong cùng đoạn vòng */
  | { type: 'item_tile_moved'; from: number; to: number }
  | { type: 'item_tile_respawning'; tile: number; readyRound: number }
  | { type: 'item_draft_created'; seat: Seat; draftId: string; source: 'pickup' | 'pity'; choices: string[] }
  | { type: 'item_draft_selected'; seat: Seat; draftId: string; itemId: string | null; replaced?: string | null }
  | { type: 'item_draft_timeout'; seat: Seat; draftId: string }
  | { type: 'item_replaced'; seat: Seat; slot: number; oldItemId: string | null; newItemId: string | null }
  | { type: 'item_discarded'; seat: Seat; itemId: string | null }
  | { type: 'pity_reward'; seat: Seat; kind: 'draft' | 'bonus' | 'defense' | 'mobility' }
  | { type: 'trap_placed'; seat: Seat; tile: number }
  | { type: 'trap_expired'; seat: Seat; tile: number }
  | { type: 'home_gate_opened'; seat: Seat; pieceId: number; tile: number; turn: number }
  | { type: 'barrier_placed'; seat: Seat; tiles: number[] }
  | { type: 'barrier_expired'; tile: number }
  /** vật phẩm đổi chủ hoặc đổi dạng; ngoài người liên quan thì không thấy `itemId` */
  | { type: 'item_changed'; seat: Seat; kind: 'steal' | 'upgrade' | 'duplicate' | 'discard'; itemId: string | null; fromItemId?: string | null; victim?: Seat }
  | { type: 'inventory_revealed'; seat: Seat; target: Seat; items: string[] }
  | { type: 'traps_revealed'; seat: Seat; tiles: number[] }
  | { type: 'trap_triggered'; seat: Seat; owner: Seat; pieceId: number; from: number; to: number; path: number[] }
  | { type: 'item_bought'; seat: Seat; itemId: string; price: number }
  | { type: 'energy'; seat: Seat; amount: number; total: number; reason: 'turn' | 'spawn' | 'capture' | 'captured' | 'goal' | 'skill' | 'item' | 'item_cost' | 'level' | 'steal' | 'stolen' | 'bounty' | 'leader' | 'shop'; /** Băng/Mộc/Lôi rút năng lượng: quân bị rút, để phát hiệu ứng */ drainPiece?: number }
  | { type: 'level_up'; seat: Seat; level: number; cap: number; /** các dòng nâng kỹ năng vừa nhận (có nhân vật) */ gain?: string[] }
  | { type: 'status_applied'; seat: Seat; pieceId: number; status: string; turns: number; amount?: number }
  | { type: 'status_ended'; pieceId: number; status: string }
  | { type: 'status_blocked'; pieceId: number; status: string; reason: 'immune' | 'dr' | 'cap' }
  /** Song Mệnh: hai kết quả; `fate_picked` báo kết quả được chọn */
  | { type: 'fate_rolled'; seat: Seat; options: number[][] }
  | { type: 'fate_picked'; seat: Seat; index: number; values: number[] }
  /** Lôi: chuỗi sét theo thứ tự (nguồn → các mục tiêu), `blockedBy` là quân có khiên làm đứt chuỗi */
  | { type: 'lightning_chain'; seat: Seat; source: number; targets: number[]; blockedBy?: number }
  | { type: 'zone_placed'; seat: Seat; tiles: number[]; turns: number }
  | { type: 'zone_expired'; seat: Seat }
  /** Thủy Ảnh kích hoạt: quân bị đá được dịch chuyển lùi thay vì về chuồng */
  | { type: 'phantom_relocated'; seat: Seat; attacker: Seat; pieceId: number; from: number; to: number; path: number[] }
  /** Thạch: khiên phản chấn kẻ đá quân */
  | { type: 'counter_strike'; seat: Seat; attackerId: number; shieldedId: number; from: number; to: number; path: number[] }
  | { type: 'hidden' } // thay cho sự kiện người xem không được biết, để số thứ tự vẫn liền
  | { type: 'extra_turn'; seat: Seat }
  /** ±1 trước khi tung không có nước đi hợp lệ nên dùng kết quả gốc */
  | { type: 'adjust_failed'; seat: Seat }
  /** lên bậc chuồng cao nhất còn trống: thưởng thêm lượt */
  | { type: 'home_bonus'; seat: Seat; pieceId: number; step: number }
  | { type: 'triple_extra'; seat: Seat }
  | { type: 'turn'; seat: Seat; phase: Phase; round: number }
  | { type: 'finished'; seat: Seat; rank: number }
  /** 2v2: người chơi đã đưa đủ quân về đích (đội chưa chắc thắng) */
  | { type: 'player_completed'; seat: Seat; finishedPieces: number; teamFinished: number }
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
