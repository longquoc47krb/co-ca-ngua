// Message socket dùng chung server–client. Schema (client → server) kiểm tra lúc chạy ở server;
// client chỉ import kiểu nên zod không vào bundle web.
import type { MatchState, RulePreset, Seat } from '@ccn/engine';
import { z } from 'zod';

const seat = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const preset = z.enum(['chuan-viet', 'nhanh']);
const settings = {
  rulePreset: preset.optional(),
  arena: z.string().max(32).optional(),
  dice: z.union([z.literal(1), z.literal(2)]).optional(),
  isPrivate: z.boolean().optional(),
  maxPlayers: z.number().int().min(2).max(4).optional(),
  stopOnFirstWinner: z.boolean().optional(),
  teams: z.boolean().optional(),
  characters: z.boolean().optional(),
  items: z.boolean().optional(),
};
const action = z.union([
  z.object({ type: z.literal('roll') }),
  z.object({ type: z.literal('move'), pieceId: z.number().int().min(0).max(15), die: z.number().int().min(0).max(1).optional() }),
  z.object({ type: z.literal('use_skill'), target: z.number().int().min(-6).max(15).optional(), target2: z.number().int().min(0).max(15).optional() }),
  z.object({
    type: z.literal('use_item'), slot: z.number().int().min(0).max(5),
    target: z.number().int().min(0).max(15).optional(), target2: z.number().int().min(0).max(15).optional(),
  }),
  z.object({ type: z.literal('pass') }),
  z.object({ type: z.literal('buy_item'), itemId: z.string().max(48) }),
  z.object({ type: z.literal('discard_item'), slot: z.number().int().min(0).max(5) }),
  z.object({ type: z.literal('pick_fate'), index: z.number().int().min(0).max(1) }),
  z.object({ type: z.literal('draft_pick'), draftId: z.string().max(32), itemId: z.string().max(48).nullable(), replaceSlot: z.number().int().min(0).max(5).optional() }),
]);

const pid = z.string().min(1).max(32);

export const FRIEND_LIMITS = { friends: 200, pending: 50, messages: 100, textLength: 200, searchResults: 20 } as const;
export type FriendRelation = 'none' | 'friend' | 'incoming' | 'outgoing';
export interface FriendEntry { pid: string; name: string; online: boolean; unread: number }
export interface FriendsState { friends: FriendEntry[]; incoming: FriendEntry[]; outgoing: FriendEntry[] }
export interface FriendMessage { id: string; mine: boolean; at: number; text?: string; emoteId?: number; inviteCode?: string }
export interface FriendStats { pid: string; name: string; games: number; wins: number; captures: number; favorite: string | null }

export const clientMessages = {
  'room:create': z.object({ name: z.string().max(30).optional(), ...settings }),
  'room:join': z.object({ inviteCode: z.string().max(10).optional(), roomId: z.string().max(64).optional() }),
  'room:leave': z.object({}),
  'room:list': z.object({ mode: z.string().optional(), page: z.number().int().min(0).optional() }),
  'room:settings': z.object(settings),
  'room:addBot': z.object({ difficulty: z.enum(['easy', 'medium']).optional(), seat: seat.optional() }),
  'room:kick': z.object({ seat }),
  'room:character': z.object({ characterId: z.string().max(16) }),
  'room:outfit': z.object({ outfitId: z.string().max(64), seat: seat.optional() }),
  /** màu quân cá nhân #rrggbb; null = màu mặc định. `seat`: chủ phòng chọn cho ghế máy */
  'room:teamName': z.object({ team: z.union([z.literal(0), z.literal(1)]), name: z.string().max(64).nullable() }),
  'room:captain': z.object({ team: z.union([z.literal(0), z.literal(1)]), pid: z.string().max(64) }),
  'room:teamEmblem': z.object({ team: z.union([z.literal(0), z.literal(1)]), emblem: z.enum(['thanh_long', 'bach_ho', 'chu_tuoc', 'huyen_vu']).nullable() }),
  'room:color': z.object({ color: z.string().max(9).nullable(), seat: seat.optional() }),
  'room:ready': z.object({ ready: z.boolean() }),
  'room:start': z.object({}),
  'room:seat': z.object({ seat }),
  /** đổi chỗ hai ghế (chủ phòng đổi ai cũng được; người chơi chỉ đổi ghế mình với ghế máy/ghế trống) */
  'room:swap': z.object({ a: seat, b: seat }),
  /** chủ phòng: ghép đội ngẫu nhiên */
  'room:shuffle': z.object({}).optional(),
  /** chủ phòng: lấp ghế trống bằng máy */
  'room:fillBots': z.object({ difficulty: z.enum(['easy', 'medium']).optional() }).optional(),
  'room:rematch': z.object({}),
  'game:action': z.object({ matchId: z.string(), seq: z.number().int().min(1), expectedVersion: z.number().int().optional(), action }),
  'match:resync': z.object({ matchId: z.string(), lastEventSeq: z.number().int().optional() }),
  'chat:send': z.object({ text: z.string().min(1).max(120) }),
  'ping:send': z.object({ kind: z.enum(['caution', 'assist', 'attack', 'hold', 'skill', 'cheer']), piece: z.number().int().min(0).max(15).optional() }),
  'emote:send': z.object({ emoteId: z.number().int().min(0).max(15) }),
  'friends:list': z.object({}),
  'friends:search': z.object({ q: z.string().max(40) }),
  'friends:add': z.object({ pid }),
  'friends:respond': z.object({ pid, accept: z.boolean() }),
  'friends:remove': z.object({ pid }),
  'friends:messages': z.object({ pid }),
  'friends:send': z.object({ pid, text: z.string().max(200).optional(), emoteId: z.number().int().min(0).max(15).optional() }),
  'friends:read': z.object({ pid }),
  'friends:invite': z.object({ pid }),
  'friends:stats': z.object({ pid }),
};
export type ClientEvent = keyof typeof clientMessages;

// ---------- server → client ----------
export type RoomStatus = 'LOBBY' | 'READY_CHECK' | 'PLAYING' | 'CLOSED';

export interface RoomSettings {
  rulePreset: RulePreset;
  dice: 1 | 2;
  mapId: string;
  /** bản đồ (cảnh chơi) chủ phòng chọn */
  arena: string;
  isPrivate: boolean;
  maxPlayers: number;
  stopOnFirstWinner: boolean;
  /** đồng đội 2v2: ghế đối diện là một đội */
  teams: boolean;
  /** tên đội tự đặt (2v2); thiếu = tên mặc định của đội */
  teamNames?: [string | null, string | null];
  /** biểu tượng Tứ Linh mỗi đội chọn làm đại diện (thiếu = biểu tượng mặc định của đội) */
  teamEmblems?: [string | null, string | null];
  /** bật nhân vật và kỹ năng */
  characters: boolean;
  items: boolean;
}
export interface RoomSeat {
  seat: number;
  kind?: 'human' | 'bot';
  pid?: string;
  name?: string;
  level?: string;
  character?: string;
  outfit?: string;
  /** màu quân cá nhân (#rrggbb), chỉ để hiển thị */
  color?: string;
  /** đội trưởng của đội (2v2) */
  captain?: boolean;
  ready?: boolean;
  online?: boolean;
  empty?: 'open' | 'closed';
}
export interface RoomView {
  roomId: string;
  inviteCode: string;
  name: string;
  hostPid: string | null;
  status: RoomStatus;
  settings: RoomSettings;
  readyDeadline: number | null;
  matchId: string | null;
  seats: RoomSeat[];
}
export interface MatchMeta {
  matchId: string;
  seedHash: string;
  mapId: string;
  arena: string;
  ruleConfig: MatchState['config'];
  teamNames?: [string | null, string | null];
  teamEmblems?: [string | null, string | null];
  items: boolean;
  seats: { seat: Seat; pid?: string; name: string; kind: 'human' | 'bot'; status: string; level?: string; character?: string; outfit?: string; color?: string }[];
}
export interface TurnInfo {
  seat: Seat;
  phase: 'ROLL' | 'MOVE';
  dice: number[] | null;
  natural: number[] | null;
  moves: { pieceId: number; die?: number }[];
  legal: number[];
  deadline: number | null;
  /** thời gian còn lại (ms) lúc máy chủ gửi: client tự tính hạn theo đồng hồ của mình */
  msLeft?: number | null;
  round: number;
  /** kỹ năng ghế đang đi dùng được lúc này */
  skill: { targets: number[] | null; targets2?: Record<number, number[]> } | null;
  /** ghế đang đi có kỹ năng nhưng chưa dùng được: lý do để hiện cạnh nút */
  skillWhy?: string | null;
  cooldowns: Record<number, number>;
  /** năng lượng từng ghế (công khai) */
  energy: Record<number, number>;
  /** cấp độ từng ghế (theo số quân đã đá); trần năng lượng = 100 + 25 mỗi cấp */
  levels: Record<number, number>;
  /** điểm xếp hạng hiện tại từng ghế (công khai; cách tính ở ENERGY.leader) và ghế đang dẫn đầu rõ ràng, null nếu chưa ai hơn đủ cách biệt */
  standings?: Record<number, number>;
  leader?: number | null;
  /** thống kê trận từng ghế (công khai) */
  stats: Record<number, { captures: number; captured: number; sixes: number; distance: number; score?: number }>;
  shields: { pieceId: number; turns: number }[];
  /** các trạng thái khác (chậm, câm lặng, miễn khống chế…) đang có trên bàn */
  statuses: { pieceId: number; status: string; turns: number; amount?: number }[];
  /** quân đang ngủ */
  sleeping: number[];
  /** nước sắp đi là đi lùi */
  reverse: boolean;
  /** ô đang có hộp vật phẩm */
  boxes: number[];
  /** 8 ô vật phẩm cố định và trạng thái hồi */
  itemTiles: { tile: number; status: 'AVAILABLE' | 'CLAIMED' | 'RESPAWNING' | 'DISABLED'; readyRound?: number }[];
  /** lượt chọn 1 trong 3 đang chờ; người ngoài cuộc thấy `choices` rỗng */
  draft: { id: string; seat: Seat; choices: string[]; seconds: number; source: 'pickup' | 'pity'; deadline: number | null } | null;
  /** vùng cấm công khai của Mộc */
  zones: { tiles: number[]; owner: Seat; turns: number }[];
  /** Tường chắn công khai (vật phẩm Tường Đá, Hàng Rào Gai) */
  barriers: { tile: number; owner: Seat; expires: number }[];
  /** ghế đã mở cổng chuồng (chỉ có nghĩa khi `ruleConfig.homeGate`) */
  gates: Seat[];
  /** Song Mệnh đang chờ chọn một trong hai kết quả */
  fate: number[][] | null;
  /** bẫy của chính người xem */
  traps: { tile: number; owner: Seat }[];
  /** túi đồ của người xem (ID vật phẩm) */
  items: string[];
  itemCounts: Record<number, number>;
  /** số món đã mua ở cửa hàng trong lượt cá nhân hiện tại */
  buys?: number;
  /** số món người xem đã mua cả trận (tăng giá theo số này) */
  shopCount?: number;
  /** số vòng người xem còn phải chờ để mua tiếp */
  shopWait?: number;
  /** vật phẩm người xem dùng được lúc này (chỉ khi đến lượt họ) */
  itemOptions: { slot: number; targets: number[] | null; targets2?: Record<number, number[]> }[];
}
export interface MatchEnded {
  matchId: string;
  ranking: Seat[];
  seed: string;
  reason: string;
  closesAt: number;
  scores: { seat: Seat; rank: number; captures: number; captured: number; sixes: number; distance: number; score?: number }[];
}
