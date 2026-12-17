import { getMap, tileIndex } from './map';
import { apply, movablePieces, targetProg } from './rules';
import type { MatchState, Seat } from './types';
import type { Rng } from './rng';

export type BotLevel = 'easy' | 'medium' | 'hard';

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
  // quân vừa ra quân (chưa rời ô xuất quân) cũng bị đe dọa bởi quân đang chờ trong chuồng gần như không đáng kể
  return n;
}

/** V(s): giá trị trạng thái theo góc nhìn của `seat` (mục 10.1, bản rút gọn cho V1) */
export function evaluate(state: MatchState, seat: Seat): number {
  const L = getMap(state.mapId).loopLength;
  let mine = 0, theirs = 0, risk = 0;
  for (const p of state.pieces) {
    const owner = p.seat;
    if (!state.seats[owner].active || state.left.includes(owner)) continue;
    const v = p.prog < 0 ? 0 : p.prog + 1 + (p.prog >= L ? 12 : 0) + (p.prog >= 0 ? 4 : 0);
    if (owner === seat) {
      mine += v;
      risk += (v / 6) * opponentThreats(state, owner, p.prog) * 0.85;
    } else theirs += v;
  }
  const others = Math.max(1, state.seats.filter((s) => s.active && s.seat !== seat && !state.left.includes(s.seat)).length);
  return mine - risk - (theirs / others) * 0.45;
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

  if (level === 'hard') return chooseHard(state, seat, legal);

  // medium: tham lam 1 bước theo V(s) + nhiễu 10%
  if (rng() < 0.1) return pick(legal, rng);
  let best = legal[0], bestV = -Infinity;
  for (const id of legal) {
    const res = apply(state, { type: 'move', pieceId: id });
    let v = evaluate(res.state, seat);
    if (res.events.some((e) => e.type === 'captured')) v += 6;
    if (res.events.some((e) => e.type === 'finished')) v += 40;
    // ưu tiên không để tụt hậu khi không có gì đặc biệt
    v += rng() * 0.01;
    if (v > bestV) { bestV = v; best = id; }
  }
  return best;
}

/** Trọng số của bot Khó, chỉnh bằng `pnpm sim`. */
const HARD = { home: 100, capture: 40, victim: 1, spawn: 40, lead: 0.3, risk: 2, keep: 10 };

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
      const asked: MatchState = { ...state, turn: { seat: s.seat, phase: 'MOVE', dice, sixes: 0, legal } };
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
  for (const [id, p] of chance) loss += p * (state.pieces[id].prog + HARD.keep);
  return loss;
}

/** Thứ tự ưu tiên của một quân đua (lên chuồng, đá, ra quân, quân dẫn đầu) trừ đi nguy cơ bị đá. */
function chooseHard(state: MatchState, seat: Seat, legal: number[]): number {
  const L = getMap(state.mapId).loopLength;
  const d = state.turn.dice as number;
  let best = legal[0], bestV = -Infinity;
  for (const pieceId of legal) {
    const piece = state.pieces[pieceId];
    const to = targetProg(state, piece, d) as number;
    const res = apply(state, { type: 'move', pieceId });
    let v = piece.prog * HARD.lead;
    if (to >= L) v += HARD.home;
    if (piece.prog === -1) v += HARD.spawn;
    for (const e of res.events) if (e.type === 'captured') v += HARD.capture + e.fromProg * HARD.victim;
    if (res.events.some((e) => e.type === 'finished')) v += 10_000;
    if (res.state.status === 'playing') v -= expectedLoss(res.state, seat) * HARD.risk;
    if (v > bestV) { bestV = v; best = pieceId; }
  }
  return best;
}
