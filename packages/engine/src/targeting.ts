// Target Resolver tập trung: một nơi duy nhất quyết định ai là bản thân / đồng minh / đối thủ.
// Engine (kỹ năng, vật phẩm), server (kiểm tra hành động), AI và giao diện chọn mục tiêu đều dùng lại.
// Quan hệ chỉ dựa vào ghế và `teamId` (xem teams.ts), không bao giờ dựa vào màu quân.
import type { AbilityDef, SkillOp } from '@ccn/content';
import { allied } from './teams';
import type { MatchState, Seat } from './types';

export type TargetClass = 'SELF' | 'ALLY' | 'ENEMY' | 'ALL_ALLIES' | 'ALL_ENEMIES' | 'BOARD';
export type Relation = 'self' | 'ally' | 'enemy';

/** Quan hệ của chủ quân `owner` đối với người ra tay `actor`. */
export const relationOf = (state: { config: Pick<MatchState['config'], 'teams'> }, actor: Seat, owner: Seat): Relation =>
  owner === actor ? 'self' : allied(state, actor, owner) ? 'ally' : 'enemy';

/** Ghế còn trong trận (chưa bỏ cuộc, đang chơi). */
const inGame = (state: MatchState, seat: Seat) => state.seats[seat].active && !state.left.includes(seat);

/** Đồng đội của `seat` (chỉ có khi chơi 2v2 và đồng đội chưa bỏ cuộc). */
export const mateOf = (state: MatchState, seat: Seat): Seat | null => {
  if (!state.config.teams) return null;
  const mate = state.seats.find((s) => s.seat !== seat && allied(state, seat, s.seat))?.seat;
  return mate !== undefined && inGame(state, mate) ? mate : null;
};

/** Các ghế thuộc lớp mục tiêu. `BOARD` không gắn với ghế nào. */
export function seatsIn(state: MatchState, actor: Seat, cls: TargetClass): Seat[] {
  switch (cls) {
    case 'SELF': return [actor];
    case 'ALLY': { const m = mateOf(state, actor); return m === null ? [] : [m]; }
    case 'ALL_ALLIES': { const m = mateOf(state, actor); return m === null ? [actor] : [actor, m]; }
    case 'ENEMY':
    case 'ALL_ENEMIES':
      // đối thủ còn trong trận (người đã về hạng ở chế độ thường thì không còn là mục tiêu)
      return state.seats.filter((s) => s.active && !allied(state, actor, s.seat) && !state.left.includes(s.seat) && !state.ranking.includes(s.seat)).map((s) => s.seat);
    case 'BOARD': return [];
  }
}

/** Quân thuộc lớp mục tiêu (kể cả quân đang ở chuồng; bộ lọc vị trí do từng kỹ năng thêm). */
export const piecesIn = (state: MatchState, actor: Seat, cls: TargetClass) => {
  const seats = seatsIn(state, actor, cls);
  return state.pieces.filter((p) => seats.includes(p.seat));
};

// ---- Phân loại kỹ năng / vật phẩm -------------------------------------------------------------

/** Hiệu ứng tác động lên mọi đối thủ trong vùng ảnh hưởng, không bao giờ lên đồng minh. */
const AOE_ENEMY_OPS = new Set<string>(['quake', 'chain_lightning', 'frost_field', 'root_zone', 'status_area', 'tide']);

/** Lớp mục tiêu của một kỹ năng / vật phẩm. Có thể khai báo rõ bằng `targetClass` trong dữ liệu; không thì suy ra. */
export function classesOf(def: Pick<AbilityDef, 'target' | 'effects'> & { targetClass?: TargetClass[] }): TargetClass[] {
  if (def.targetClass?.length) return def.targetClass;
  const ops = def.effects as SkillOp[];
  // hỗ trợ đồng đội chỉ khi đặc tả cho phép: hiện chỉ Hồi Năng Lượng chọn người nhận (mình hoặc đồng đội)
  if (ops.some((e) => e.op === 'energy_restore')) return ['SELF', 'ALLY'];
  switch (def.target) {
    case 'enemy_piece': return ['ENEMY'];
    case 'swap': return ['SELF', 'ENEMY'];
    case 'any_piece': return ['SELF', 'ENEMY'];
    case 'chain': return ['SELF', 'ALL_ENEMIES'];
    case 'zone':
    case 'trap_spot': return ['SELF', 'BOARD'];
    default:
      return ops.some((e) => AOE_ENEMY_OPS.has(e.op)) ? ['SELF', 'ALL_ENEMIES'] : ['SELF'];
  }
}

/** Gây hại: có tác động lên đối thủ và không có lựa chọn nhắm vào đồng minh. */
export const isHostile = (def: Parameters<typeof classesOf>[0]): boolean => {
  const c = classesOf(def);
  return (c.includes('ENEMY') || c.includes('ALL_ENEMIES') || c.includes('BOARD')) && !c.includes('ALLY') && !c.includes('ALL_ALLIES');
};

const OK = (rel: Relation, allowed: Relation[]) => allowed.includes(rel);

/** Quan hệ cho phép của từng lựa chọn (`target`, `target2`). */
function slots(def: Parameters<typeof classesOf>[0]): [Relation[]?, Relation[]?] {
  const ops = def.effects as SkillOp[];
  if (ops.some((e) => e.op === 'energy_restore')) return [['self', 'ally']];
  switch (def.target) {
    case 'enemy_piece': return [['enemy']];
    case 'swap':
    case 'chain': return [['self'], ['enemy']];
    case 'any_piece': return [['self', 'enemy']];
    case 'own_piece':
    case 'dash':
    case 'zone':
    case 'trap_spot': return [['self']];
    default: return [];
  }
}

/**
 * Kiểm tra quan hệ của mục tiêu đã chọn. `target`/`target2` là id quân (hoặc ghế với Hồi Năng Lượng).
 * Là lớp chốt thứ hai sau danh sách lựa chọn hợp lệ: không tin dữ liệu máy khách gửi lên.
 */
export function targetsAllowed(state: MatchState, actor: Seat, def: Parameters<typeof classesOf>[0], target?: number, target2?: number): boolean {
  const [first, second] = slots(def);
  const ownerOf = (id: number | undefined, isSeat: boolean): Seat | null => (id === undefined ? null : isSeat ? ((id as Seat) in state.seats ? (id as Seat) : null) : state.pieces[id]?.seat ?? null);
  const seatTarget = (def.effects as SkillOp[]).some((e) => e.op === 'energy_restore');
  if (first && target !== undefined) {
    const o = ownerOf(target, seatTarget);
    if (o === null || !OK(relationOf(state, actor, o), first)) return false;
  }
  if (second && target2 !== undefined) {
    const o = ownerOf(target2, false);
    if (o === null || !OK(relationOf(state, actor, o), second)) return false;
  }
  return true;
}
