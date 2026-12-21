import { STATUSES, type AbilityDef } from '@ccn/content';
import type { GameEvent } from './types';

/** Một câu mô tả tác động đã xảy ra của kỹ năng hay vật phẩm, kèm các quân bị ảnh hưởng. */
export interface EffectLine { text: string; pieceIds: number[] }

/** Các sự kiện là hệ quả của một lần dùng kỹ năng / vật phẩm (đi ngay sau `skill_used` / `item_used`). */
export const EFFECT_EVENTS = new Set<GameEvent['type']>(['die_changed', 'shielded', 'pushed', 'slept', 'swapped', 'trap_placed', 'trap_expired', 'status_applied', 'status_blocked', 'status_ended', 'energy', 'fate_rolled', 'zone_placed', 'shield_ended', 'kick_blocked', 'announce']);

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const stripPhase = (s: string) => s.replace(/^(Trước|Sau) khi tung:\s*/u, '');

/**
 * Câu kết quả cụ thể ("Quân #2 của An bị đẩy lùi 4 ô"), lấy con số thật từ các sự kiện.
 * Kỹ năng không sinh sự kiện riêng (vd đổi chiều) thì dùng phần mô tả chung của nó.
 * `label` đặt tên một quân cho người đọc.
 */
export function describeEffect(def: AbilityDef | undefined, followUps: readonly GameEvent[], label: (pieceId: number) => string): EffectLine {
  const parts: string[] = [];
  const pieceIds: number[] = [];
  const shieldTurns = def?.effects.find((e) => e.op === 'shield');
  const trap = def?.effects.find((e) => e.op === 'place_trap');
  for (const e of followUps) {
    switch (e.type) {
      case 'die_changed': parts.push(`xúc xắc ${e.from.join(', ')} thành ${e.to.join(', ')}`); break;
      case 'shielded':
        parts.push(`${label(e.pieceId)} không bị đá${shieldTurns?.op === 'shield' ? ` trong ${shieldTurns.turns} vòng` : ''}`);
        pieceIds.push(e.pieceId); break;
      case 'shield_ended': parts.push(`khiên của ${label(e.pieceId)} vỡ`); pieceIds.push(e.pieceId); break;
      case 'pushed': parts.push(`${label(e.pieceId)} bị đẩy lùi ${e.from - e.to} ô`); pieceIds.push(e.pieceId); break;
      case 'slept': parts.push(`${label(e.pieceId)} không đi được trong lượt kế`); pieceIds.push(e.pieceId); break;
      case 'swapped': parts.push(`${label(e.pieceId)} đổi chỗ với ${label(e.otherId)}`); pieceIds.push(e.pieceId, e.otherId); break;
      case 'zone_placed': parts.push(`dựng vùng cấm ${e.tiles.length} ô, đối thủ đi qua tốn gấp đôi số bước`); break;
      case 'fate_rolled': parts.push(`tung hai kết quả ${e.options.map((o) => o.join('+')).join(' và ')}, chọn một`); break;
      case 'trap_expired': parts.push('bẫy hết hạn'); break;
      case 'trap_placed': parts.push(`giấu bẫy${trap?.op === 'place_trap' ? `, ${trap.onPass ? 'ai đi qua hoặc dừng ở đó' : 'ai dừng ở đó'} bị lùi ${trap.back} ô` : ''}`); break;
      case 'status_applied': parts.push(`${label(e.pieceId)} bị ${STATUSES[e.status]?.name.toLowerCase() ?? e.status}${e.amount && e.amount > 1 ? ` (mức ${e.amount})` : ''} trong ${e.turns} lượt`); pieceIds.push(e.pieceId); break;
      case 'status_blocked': parts.push(`${label(e.pieceId)} không chịu ${STATUSES[e.status]?.name.toLowerCase() ?? e.status}: ${({ immune: 'đang được bảo vệ', dr: 'vừa bị khống chế liên tiếp', cap: 'đã có quá nhiều quân bị khống chế' } as const)[e.reason]}`); pieceIds.push(e.pieceId); break;
      case 'status_ended': parts.push(`${label(e.pieceId)} hết ${STATUSES[e.status]?.name.toLowerCase() ?? e.status}`); pieceIds.push(e.pieceId); break;
      case 'energy': if (e.reason === 'item') parts.push(`hồi ${e.amount} năng lượng`); break;
      default: break;
    }
  }
  if (parts.length === 0) return { text: def ? upper(stripPhase(def.description).replace(/\.$/, '')) : 'Dùng một vật phẩm bí mật', pieceIds };
  return { text: upper(parts.join('; ')), pieceIds };
}
