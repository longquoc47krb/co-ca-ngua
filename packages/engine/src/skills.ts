// Truy vấn kỹ năng: khiên, điều kiện dùng, mục tiêu hợp lệ. Không biết tên nhân vật hay kỹ năng cụ thể.
import { CHARACTERS, ITEMS, SKILLS, type AbilityDef, type ItemDef, type SkillDef } from '@ccn/content';
import { getMap, tileIndex } from './map';
import type { MatchState, Piece, Seat } from './types';

export const skillOf = (state: MatchState, seat: Seat): SkillDef | null => {
  const id = state.characters?.[seat];
  return id ? SKILLS[CHARACTERS[id].skill] : null;
};

export const isShielded = (state: Pick<MatchState, 'effects'>, pieceId: number): boolean =>
  state.effects?.some((e) => e.kind === 'shield' && e.pieceId === pieceId) ?? false;

/** Ô đích khi một quân trên đường vòng bị đẩy lùi, hoặc null nếu không đẩy được. */
export function pushTarget(state: MatchState, piece: Piece, steps: number): number | null {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  if (piece.prog <= 0 || piece.prog >= L || isShielded(state, piece.id)) return null;
  const to = Math.max(0, piece.prog + steps);
  const idx = tileIndex(map, piece.seat, to);
  const taken = state.pieces.some((p) => p.id !== piece.id && p.prog >= 0 && p.prog < L && tileIndex(map, p.seat, p.prog) === idx);
  return taken ? null : to;
}

export interface SkillOption {
  skill: SkillDef;
  /** null = kỹ năng không cần chọn mục tiêu */
  targets: number[] | null;
}

export interface ItemOption {
  slot: number;
  item: ItemDef;
  targets: number[] | null;
}

/** `movable(dice)` do rules cung cấp để tránh phụ thuộc vòng. */
type Movable = (dice: number) => number[];

/** Mục tiêu nếu dùng được lúc này (null = không cần chọn), hoặc undefined nếu không dùng được. */
function usable(state: MatchState, def: AbilityDef, movable: Movable): number[] | null | undefined {
  const { seat, phase, dice } = state.turn;
  if ((def.activation.phase === 'pre_roll') !== (phase === 'ROLL')) return undefined;

  const effect = def.effects[0];
  const map = getMap(state.mapId);
  const L = map.loopLength;
  let candidates: Piece[] | null = null;
  if (def.target === 'own_piece') {
    candidates = state.pieces.filter((p) => {
      if (p.seat !== seat || p.prog < 0 || p.prog >= L) return false;
      if (effect.op === 'shield') return !isShielded(state, p.id);
      if (effect.op !== 'place_trap') return true;
      const idx = tileIndex(map, seat, p.prog);
      // chỉ xét bẫy của chính mình: lựa chọn không được làm lộ bẫy người khác
      return map.tiles[idx].type !== 'spawn' && !state.traps.some((t) => t.owner === seat && t.tile === idx);
    });
  } else if (def.target === 'enemy_piece') {
    candidates = state.pieces.filter((p) => p.seat !== seat && !state.left.includes(p.seat) && (effect.op !== 'move_by' || pushTarget(state, p, effect.steps) !== null));
  }
  if (candidates) return candidates.length ? candidates.map((p) => p.id) : undefined;
  if (effect.op === 'modify_die' && movable((dice as number) + effect.amount).length === 0) return undefined;
  return null;
}

/** Kỹ năng ghế đang đi có thể dùng ngay lúc này, hoặc null. */
export function skillOptionFor(state: MatchState, movable: Movable): SkillOption | null {
  const { seat, skillUsed } = state.turn;
  if (state.status !== 'playing' || skillUsed) return null;
  const skill = skillOf(state, seat);
  if (!skill || (state.cooldowns?.[seat] ?? 0) > 0) return null;
  const targets = usable(state, skill, movable);
  return targets === undefined ? null : { skill, targets };
}

/** Vật phẩm trong túi ghế đang đi dùng được ngay lúc này. */
export function itemOptionsFor(state: MatchState, movable: Movable): ItemOption[] {
  const { seat, itemUsed } = state.turn;
  if (state.status !== 'playing' || itemUsed) return [];
  return (state.inventory?.[seat] ?? []).flatMap((id, slot) => {
    const item = ITEMS[id];
    if (!item) return []; // vật phẩm bị che trong góc nhìn của người khác
    const targets = usable(state, item, movable);
    return targets === undefined ? [] : [{ slot, item, targets }];
  });
}
