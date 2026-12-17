import { getMap, tileIndex } from './map';
import { apply, movablePieces, skillOption, targetProg } from './rules';
import { isShielded } from './skills';
import type { Action, MatchState, Seat } from './types';
import type { Rng } from './rng';

export type BotLevel = 'easy' | 'medium' | 'hard';

/** Số quân đối thủ đứng sau trong tầm một lần tung (ước lượng nhanh, bỏ qua luật chặn). */
function opponentThreats(state: MatchState, seat: Seat, prog: number): number {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  if (prog < 0 || prog >= L) return 0;
  const idx = tileIndex(map, seat, prog);
  let n = 0;
  for (const p of state.pieces) {
    if (p.seat === seat || p.prog < 0 || p.prog >= L) continue;
    const dist = (idx - tileIndex(map, p.seat, p.prog) + L) % L;
    if (dist >= 1 && dist <= 6) n += 1;
  }
  return n;
}

function pick<T>(arr: T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Chọn quân để đi trong pha MOVE. Trả về pieceId. */
export function chooseMove(state: MatchState, level: BotLevel, rng: Rng): number {
  const seat = state.turn.seat;
  const legal = state.turn.legal;
  if (legal.length === 1) return legal[0];
  const L = getMap(state.mapId).loopLength;
  const d = state.turn.dice as number;

  if (level === 'easy') {
    if (rng() < 0.25) return pick(legal, rng);
    // vào đích > đá > ra quân > quân xa nhất
    const scored = legal.map((id) => {
      const piece = state.pieces[id];
      const to = targetProg(state, piece, d) as number;
      const res = apply(state, { type: 'move', pieceId: id });
      const captured = res.events.some((e) => e.type === 'captured');
      const cat = to >= L ? 3 : captured ? 2 : piece.prog === -1 ? 1 : 0;
      return { id, cat, far: piece.prog };
    });
    scored.sort((a, b) => b.cat - a.cat || b.far - a.far);
    if (scored[0].cat === 2 && rng() < 0.3) return pick(legal, rng);
    return scored[0].id;
  }

  if (level === 'hard') return chooseRacer(state, seat, legal, expectedLoss);

  // medium: cùng thứ tự ưu tiên nhưng ước lượng nguy hiểm sơ sài và hay đi ngẫu hứng
  if (rng() < MEDIUM_NOISE) return pick(legal, rng);
  return chooseRacer(state, seat, legal, roughLoss);
}

/** Trọng số của bot Vừa/Khó, chỉnh bằng `pnpm sim`. */
const MEDIUM_NOISE = 0.1;
const W = { home: 100, capture: 40, victim: 1, spawn: 40, lead: 0.3, risk: 2, keep: 10 };

/**
 * Tổng giá trị kỳ vọng bị mất ở lượt tới: với từng đối thủ và từng mặt xúc xắc, quân nào của mình
 * đang đá được (theo đúng luật, gồm luật chặn). Chỉ dùng thông tin công khai, không đọc `state.rng`.
 */
function expectedLoss(state: MatchState, seat: Seat): number {
  const chance = new Map<number, number>(); // pieceId → xác suất bị đá
  for (const s of state.seats) {
    if (!s.active || s.seat === seat || state.left.includes(s.seat) || state.ranking.includes(s.seat)) continue;
    const hits = new Map<number, number>();
    for (let dice = 1; dice <= 6; dice++) {
      const legal = movablePieces(state, s.seat, dice);
      const asked: MatchState = { ...state, turn: { ...state.turn, seat: s.seat, phase: 'MOVE', dice, legal } };
      const threatened = new Set<number>();
      for (const pieceId of legal) {
        for (const e of apply(asked, { type: 'move', pieceId }).events) {
          if (e.type === 'captured' && e.victimSeat === seat) threatened.add(e.pieceId);
        }
      }
      for (const id of threatened) hits.set(id, (hits.get(id) ?? 0) + 1 / 6);
    }
    for (const [id, p] of hits) chance.set(id, 1 - (1 - (chance.get(id) ?? 0)) * (1 - p));
  }
  let loss = 0;
  for (const [id, p] of chance) loss += p * (state.pieces[id].prog + W.keep);
  return loss;
}

function roughLoss(state: MatchState, seat: Seat): number {
  let loss = 0;
  for (const p of state.pieces) {
    if (p.seat === seat && !isShielded(state, p.id)) loss += Math.min(1, opponentThreats(state, seat, p.prog) / 6) * (p.prog + W.keep);
  }
  return loss;
}

/** Thứ tự ưu tiên của một quân đua (lên chuồng, đá, ra quân, quân dẫn đầu) trừ đi nguy cơ bị đá. */
function chooseRacer(state: MatchState, seat: Seat, legal: number[], lossOf: (s: MatchState, seat: Seat) => number): number {
  const L = getMap(state.mapId).loopLength;
  const d = state.turn.dice as number;
  let best = legal[0], bestV = -Infinity;
  for (const pieceId of legal) {
    const v = moveScore(state, seat, pieceId, lossOf);
    if (v > bestV) { bestV = v; best = pieceId; }
  }
  return best;
}

type Loss = (s: MatchState, seat: Seat) => number;

function moveScore(state: MatchState, seat: Seat, pieceId: number, lossOf: Loss): number {
  const L = getMap(state.mapId).loopLength;
  const piece = state.pieces[pieceId];
  const to = targetProg(state, piece, state.turn.dice as number) as number;
  const res = apply(state, { type: 'move', pieceId });
  let v = piece.prog * W.lead;
  if (to >= L) v += W.home;
  if (piece.prog === -1) v += W.spawn;
  for (const e of res.events) if (e.type === 'captured') v += W.capture + e.fromProg * W.victim;
  if (res.events.some((e) => e.type === 'finished')) v += 10_000;
  if (res.state.status === 'playing') v -= lossOf(res.state, seat) * W.risk;
  return v;
}

const bestScore = (state: MatchState, seat: Seat, lossOf: Loss) =>
  state.turn.legal.reduce((best, id) => Math.max(best, moveScore(state, seat, id, lossOf)), -Infinity);

/** Kỹ năng đáng dùng lúc này (theo ngưỡng `ai.min` trong content), hoặc null. */
function chooseSkill(state: MatchState, level: BotLevel, rng: Rng): Action | null {
  const option = skillOption(state);
  if (!option || (level === 'easy' && rng() < 0.5)) return null;
  const seat = state.turn.seat;
  const lossOf = level === 'hard' ? expectedLoss : roughLoss;
  const min = option.skill.ai.min;
  const effect = option.skill.effects[0];

  if (effect.op === 'reroll_die') {
    if (state.turn.legal.length === 0) return { type: 'use_skill' };
    // nước tốt nhất chẳng được gì hơn việc nhích quân: đổi mặt xúc xắc
    const gain = bestScore(state, seat, lossOf) - Math.max(...state.turn.legal.map((id) => state.pieces[id].prog * W.lead));
    return (state.turn.dice as number) <= 3 && gain < min ? { type: 'use_skill' } : null;
  }
  if (effect.op === 'modify_die') {
    const after = apply(state, { type: 'use_skill' }).state;
    const now = state.turn.legal.length ? bestScore(state, seat, lossOf) : -min;
    return bestScore(after, seat, lossOf) - now >= min ? { type: 'use_skill' } : null;
  }

  // kỹ năng chọn mục tiêu: lấy mục tiêu lợi nhất
  let best: number | null = null, bestValue = min;
  for (const target of option.targets ?? []) {
    let value: number;
    if (effect.op === 'shield') {
      const after = apply(state, { type: 'use_skill', target }).state;
      value = lossOf(state, seat) - lossOf(after, seat);
    } else {
      const piece = state.pieces[target];
      const after = apply(state, { type: 'use_skill', target }).state;
      value = piece.prog - after.pieces[target].prog + piece.prog / 2 + (lossOf(state, seat) - lossOf(after, seat));
    }
    if (value >= bestValue) { bestValue = value; best = target; }
  }
  return best === null ? null : { type: 'use_skill', target: best };
}

/** Hành động của bot ở bất kỳ pha nào: kỹ năng, tung, đi quân hoặc bỏ lượt. */
export function chooseAction(state: MatchState, level: BotLevel, rng: Rng): Action {
  const skill = chooseSkill(state, level, rng);
  if (skill) return skill;
  if (state.turn.phase === 'ROLL') return { type: 'roll' };
  if (state.turn.legal.length === 0) return { type: 'pass' };
  return { type: 'move', pieceId: chooseMove(state, level, rng) };
}
