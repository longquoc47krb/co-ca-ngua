// Quản lý trạng thái hiệu ứng theo dữ liệu (status_effects.json): áp, xếp chồng, miễn nhiễm, giảm dần, xóa, hết hạn.
// Không biết tên nhân vật hay kỹ năng; mọi quy tắc nằm ở dữ liệu.
import { STATUSES, STATUS_RULES } from '@ccn/content';
import type { Effect, GameEvent, MatchState, Seat } from './types';

export type BlockReason = 'immune' | 'dr' | 'cap';

const defOf = (kind: string) => {
  const d = STATUSES[kind];
  if (!d) throw new Error(`Không có trạng thái ${kind}`);
  return d;
};

const seatOf = (state: Pick<MatchState, 'pieces'>, pieceId: number): Seat => state.pieces[pieceId].seat;

/** Hiệu ứng thuộc cùng "khóa" với (pieceId, kind): theo quân, hoặc theo chủ quân với trạng thái cấp ghế. */
const sameKey = (state: Pick<MatchState, 'pieces'>, e: Effect, pieceId: number, kind: string) =>
  e.kind === kind && (defOf(kind).scope === 'seat' ? seatOf(state, e.pieceId) === seatOf(state, pieceId) : e.pieceId === pieceId);

export const hasStatus = (state: Pick<MatchState, 'effects' | 'pieces'>, pieceId: number, kind: string): boolean =>
  state.effects.some((e) => sameKey(state, e, pieceId, kind));

/** Ghế có trạng thái cấp ghế (vd câm lặng) đang hiệu lực. */
export const seatHasStatus = (state: Pick<MatchState, 'effects' | 'pieces'>, seat: Seat, kind: string): boolean =>
  state.effects.some((e) => e.kind === kind && seatOf(state, e.pieceId) === seat);

export const statusAmount = (state: Pick<MatchState, 'effects' | 'pieces'>, pieceId: number, kind: string): number =>
  state.effects.find((e) => sameKey(state, e, pieceId, kind))?.amount ?? 0;

/** Lý do một trạng thái không áp được lên quân này (không đổi state), hoặc null nếu áp được. */
export function blockReason(state: MatchState, pieceId: number, kind: string): BlockReason | null {
  const d = defOf(kind);
  if (d.blockedBy.some((k) => hasStatus(state, pieceId, k))) return 'immune';
  if (d.hardCc) {
    const seat = seatOf(state, pieceId);
    const dr = state.ccDr?.[seat];
    if (dr && state.turnCount <= dr.until) return 'dr';
    const held = state.effects.filter((e) => STATUSES[e.kind]?.hardCc && STATUSES[e.kind].scope === 'piece' && seatOf(state, e.pieceId) === seat).length;
    if (d.scope === 'piece' && held >= STATUS_RULES.maxHardCcPerSeat) return 'cap';
  }
  return null;
}

function emitApplied(e: Effect, state: MatchState, events: GameEvent[]) {
  const seat = seatOf(state, e.pieceId);
  if (e.kind === 'shield') events.push({ type: 'shielded', seat, pieceId: e.pieceId });
  else if (e.kind === 'sleep') events.push({ type: 'slept', seat, pieceId: e.pieceId });
  else events.push({ type: 'status_applied', seat, pieceId: e.pieceId, status: e.kind, turns: e.turns, amount: e.amount });
}

function emitEnded(e: Effect, events: GameEvent[]) {
  if (e.kind === 'shield') events.push({ type: 'shield_ended', pieceId: e.pieceId });
  else if (e.kind === 'sleep') events.push({ type: 'woke', pieceId: e.pieceId });
  else events.push({ type: 'status_ended', pieceId: e.pieceId, status: e.kind });
}

/** Áp một trạng thái. Trả về false (kèm sự kiện `status_blocked`) nếu bị chặn. */
export function applyStatus(state: MatchState, pieceId: number, kind: string, turns: number, amount: number | undefined, events: GameEvent[]): boolean {
  const reason = blockReason(state, pieceId, kind);
  if (reason) {
    events.push({ type: 'status_blocked', pieceId, status: kind, reason });
    // Gương Phản Chiếu: hiệu ứng bất lợi dội về một quân của kẻ tung, gương vỡ
    if (reason === 'immune' && hasStatus(state, pieceId, 'reflect') && STATUSES[kind]?.category === 'debuff') {
      state.effects = state.effects.filter((e) => !(e.kind === 'reflect' && e.pieceId === pieceId));
      events.push({ type: 'status_ended', pieceId, status: 'reflect' });
      const attacker = state.pieces
        .filter((p) => p.seat === state.turn.seat && p.seat !== seatOf(state, pieceId) && p.prog >= 0 && !hasStatus(state, p.id, kind))
        .sort((a, b) => b.prog - a.prog || a.id - b.id)[0];
      if (attacker) applyStatus(state, attacker.id, kind, turns, amount, events);
      return false;
    }
    // khiên đỡ một hiệu ứng bất lợi thì vỡ ngay
    const hostile = STATUSES[kind]?.category === 'debuff' && STATUSES[kind].blockedBy.includes('shield');
    if (hostile && hasStatus(state, pieceId, 'shield')) {
      state.effects = state.effects.filter((e) => !(e.kind === 'shield' && e.pieceId === pieceId));
      events.push({ type: 'shield_ended', pieceId });
    }
    return false;
  }
  const d = defOf(kind);
  const existing = state.effects.find((e) => sameKey(state, e, pieceId, kind));
  if (existing) {
    if (d.stacking === 'ignore') return false;
    existing.turns = Math.max(existing.turns, turns);
    if (d.stacking === 'add') existing.amount = Math.min(d.maxAmount ?? Infinity, (existing.amount ?? 0) + (amount ?? 1));
    emitApplied(existing, state, events);
  } else {
    const e: Effect = { kind, pieceId, turns, ...(d.stacking === 'add' || amount !== undefined ? { amount: Math.min(d.maxAmount ?? Infinity, amount ?? 1) } : {}) };
    state.effects.push(e);
    emitApplied(e, state, events);
  }
  if (d.hardCc) state.ccDr[seatOf(state, pieceId)] = { until: state.turnCount + STATUS_RULES.drWindowTurns };
  return true;
}

/** Hết một nhịp của chủ quân (`when`): hạn giảm 1, hết hạn thì gỡ. */
export function tickStatuses(state: MatchState, seat: Seat, when: 'owner_turn_start' | 'owner_turn_end', events: GameEvent[]) {
  const follow: Effect[] = [];
  state.effects = state.effects.filter((e) => {
    if (STATUSES[e.kind].tick !== when || seatOf(state, e.pieceId) !== seat || --e.turns > 0) return true;
    emitEnded(e, events);
    const after = STATUSES[e.kind].afterEnd;
    // hết khống chế thì được miễn nhiễm một lượt chính kế tiếp
    if (after) follow.push({ kind: after.status, pieceId: e.pieceId, turns: after.turns });
    return false;
  });
  for (const e of follow) if (!state.effects.some((x) => x.kind === e.kind && x.pieceId === e.pieceId)) { state.effects.push(e); events.push({ type: 'status_applied', seat: seatOf(state, e.pieceId), pieceId: e.pieceId, status: e.kind, turns: e.turns }); }
}

/** Cleanse (xóa hiệu ứng bất lợi của quân mình) hoặc Dispel (xóa hiệu ứng có lợi của đối thủ). Trả về số hiệu ứng đã gỡ. */
export function removeStatuses(state: MatchState, pieceId: number, mode: 'cleanse' | 'dispel', events: GameEvent[]): number {
  const seat = seatOf(state, pieceId);
  let removed = 0;
  state.effects = state.effects.filter((e) => {
    const d = STATUSES[e.kind];
    const mine = d.scope === 'seat' ? seatOf(state, e.pieceId) === seat : e.pieceId === pieceId;
    if (!mine || !(mode === 'cleanse' ? d.cleansable : d.dispellable)) return true;
    emitEnded(e, events);
    removed += 1;
    return false;
  });
  return removed;
}

/** Quân này có hiệu ứng mà Cleanse/Dispel gỡ được không (để lọc mục tiêu hợp lệ). */
export const hasRemovable = (state: MatchState, pieceId: number, mode: 'cleanse' | 'dispel'): boolean => {
  const seat = seatOf(state, pieceId);
  return state.effects.some((e) => {
    const d = STATUSES[e.kind];
    const mine = d.scope === 'seat' ? seatOf(state, e.pieceId) === seat : e.pieceId === pieceId;
    return mine && (mode === 'cleanse' ? d.cleansable : d.dispellable);
  });
};

/** Quân bị đá / về đích: bỏ trạng thái gắn riêng quân đó (trạng thái cấp ghế ở lại với chủ). */
export function dropPieceStatuses(state: MatchState, pieceId: number) {
  state.effects = state.effects.filter((e) => e.pieceId !== pieceId || STATUSES[e.kind].scope === 'seat');
}
