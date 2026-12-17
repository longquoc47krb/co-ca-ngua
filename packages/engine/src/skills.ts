// Truy vấn kỹ năng: khiên, điều kiện dùng, mục tiêu hợp lệ. Không biết tên nhân vật hay kỹ năng cụ thể.
import { CHARACTERS, SKILLS, type SkillDef } from '@ccn/content';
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

/**
 * Kỹ năng ghế đang đi có thể dùng ngay lúc này, hoặc null.
 * `movable(dice)` do rules cung cấp để tránh phụ thuộc vòng.
 */
export function skillOptionFor(state: MatchState, movable: (dice: number) => number[]): SkillOption | null {
  const { seat, phase, skillUsed, dice } = state.turn;
  if (state.status !== 'playing' || skillUsed) return null;
  const skill = skillOf(state, seat);
  if (!skill || (state.cooldowns?.[seat] ?? 0) > 0) return null;
  if ((skill.activation.phase === 'pre_roll') !== (phase === 'ROLL')) return null;

  const effect = skill.effects[0];
  const L = getMap(state.mapId).loopLength;
  let candidates: Piece[] | null = null;
  if (skill.target === 'own_piece') {
    candidates = state.pieces.filter((p) => p.seat === seat && p.prog >= 0 && p.prog < L && !(effect.op === 'shield' && isShielded(state, p.id)));
  } else if (skill.target === 'enemy_piece') {
    candidates = state.pieces.filter((p) => p.seat !== seat && !state.left.includes(p.seat) && (effect.op !== 'move_by' || pushTarget(state, p, effect.steps) !== null));
  }
  if (candidates) return candidates.length ? { skill, targets: candidates.map((p) => p.id) } : null;
  if (effect.op === 'modify_die' && movable((dice as number) + effect.amount).length === 0) return null;
  return { skill, targets: null };
}
