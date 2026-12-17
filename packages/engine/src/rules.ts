import { DEFAULT_MAP_ID } from '@ccn/content';
import { getMap, tileIndex } from './map';
import { randomInt, rollDie, seedState } from './rng';
import {
  type Action, type ApplyResult, type GameEvent, type MapDef, type MatchState, type Piece, type RuleConfig,
  type Seat, SEATS, COLORS, IllegalActionError,
} from './types';

export interface CreateMatchOptions {
  seats: Seat[]; // các ghế có người/bot
  mapId?: string;
  config: RuleConfig;
  seed: number | string; // xem seedState()
}

export function createMatch(opts: CreateMatchOptions): MatchState {
  const active = [...opts.seats].sort((a, b) => a - b);
  if (active.length < 2 || active.length > 4) throw new Error('Cần 2–4 ghế');
  const first = randomInt(seedState(opts.seed), active.length);
  const startSeat = active[first.value];
  const pieces: Piece[] = [];
  for (const seat of SEATS) for (let k = 0; k < 4; k++) pieces.push({ id: seat * 4 + k, seat, prog: -1 });
  const stats: MatchState['stats'] = {};
  for (const s of SEATS) stats[s] = { captures: 0, captured: 0, sixes: 0, distance: 0 };
  return {
    version: 0,
    eventSeq: 0,
    mapId: opts.mapId ?? DEFAULT_MAP_ID,
    config: opts.config,
    seats: SEATS.map((seat) => ({ seat, color: COLORS[seat], active: active.includes(seat) })),
    pieces,
    turn: { seat: startSeat, phase: 'ROLL', dice: null, sixes: 0, legal: [] },
    round: 1,
    turnCount: 1,
    moveCount: 0,
    ranking: [],
    status: 'playing',
    left: [],
    rng: first.state,
    stats,
  };
}

const gateProg = (loop: number) => loop - 1;

/** prog đích của một quân với số xúc xắc d, hoặc null nếu không hợp lệ */
export function targetProg(state: MatchState, piece: Piece, d: number): number | null {
  const cfg = state.config;
  const map = getMap(state.mapId);
  const L = map.loopLength;
  const GATE = gateProg(L);
  const homeSteps = map.players[piece.seat].home.length;
  const last = L + homeSteps - 1;
  const p = piece.prog;
  let t: number;

  if (p === -1) {
    if (!cfg.spawnRolls.includes(d)) return null;
    t = 0;
  } else if (p < GATE) {
    t = p + d;
    if (cfg.exactHome ? t > GATE : t > last) return null;
  } else if (p === GATE) {
    t = p + d;
    if (t > last) return null;
  } else {
    const step = p - GATE; // 1..6
    if (cfg.exactHome) {
      if (d !== step + 1 || step >= homeSteps) return null;
      t = p + 1;
    } else {
      t = p + d;
      if (t > last) return null;
    }
  }

  // Quân đang đứng trên các ô
  const occ = occupancy(state, map);

  // Luật chặn: không vượt qua bất kỳ quân nào (kể cả quân mình)
  if (cfg.blocking && p >= 0) {
    for (let q = p + 1; q < t; q++) {
      if (occupantAt(occ, map, piece.seat, q)) return null;
    }
  }
  // Điểm dừng: không dừng trên quân mình
  const at = occupantAt(occ, map, piece.seat, t);
  if (at && at.seat === piece.seat) return null;
  return t;
}

type Occ = { track: Map<number, Piece>; home: Map<string, Piece> };
function occupancy(state: MatchState, map: MapDef): Occ {
  const L = map.loopLength;
  const track = new Map<number, Piece>();
  const home = new Map<string, Piece>();
  for (const pc of state.pieces) {
    if (pc.prog < 0) continue;
    if (pc.prog < L) track.set(tileIndex(map, pc.seat, pc.prog), pc);
    else home.set(`${pc.seat}:${pc.prog}`, pc);
  }
  return { track, home };
}
function occupantAt(occ: Occ, map: MapDef, seat: Seat, prog: number): Piece | undefined {
  if (prog < map.loopLength) return occ.track.get(tileIndex(map, seat, prog));
  return occ.home.get(`${seat}:${prog}`);
}

export function movablePieces(state: MatchState, seat: Seat, d: number): number[] {
  const out: number[] = [];
  for (const pc of state.pieces) if (pc.seat === seat && targetProg(state, pc, d) !== null) out.push(pc.id);
  return out;
}

export function legalActions(state: MatchState, seat: Seat): Action[] {
  if (state.status !== 'playing' || state.turn.seat !== seat) return [];
  if (state.turn.phase === 'ROLL') return [{ type: 'roll' }];
  return state.turn.legal.map((pieceId) => ({ type: 'move', pieceId }));
}

function clone(state: MatchState): MatchState {
  return {
    ...state,
    seats: state.seats.map((s) => ({ ...s })),
    pieces: state.pieces.map((p) => ({ ...p })),
    turn: { ...state.turn, legal: [...state.turn.legal] },
    ranking: [...state.ranking],
    left: [...state.left],
    stats: Object.fromEntries(Object.entries(state.stats).map(([k, v]) => [k, { ...v }])) as MatchState['stats'],
  };
}

const isDone = (state: MatchState, seat: Seat) =>
  state.ranking.includes(seat) || state.left.includes(seat);
const isPlaying = (state: MatchState, seat: Seat) =>
  state.seats[seat].active && !isDone(state, seat);

function hasWon(state: MatchState, seat: Seat): boolean {
  const L = getMap(state.mapId).loopLength;
  const min = L - 1 + state.config.winMinStep;
  return state.pieces.filter((p) => p.seat === seat).every((p) => p.prog >= min);
}

function nextSeat(state: MatchState, from: Seat): Seat {
  for (let i = 1; i <= 4; i++) {
    const s = ((from + i) % 4) as Seat;
    if (isPlaying(state, s)) return s;
  }
  return from;
}

function advanceTurn(state: MatchState, events: GameEvent[]) {
  const prev = state.turn.seat;
  const nxt = nextSeat(state, prev);
  if (nxt <= prev) state.round += 1;
  state.turn = { seat: nxt, phase: 'ROLL', dice: null, sixes: 0, legal: [] };
  state.turnCount += 1;
  events.push({ type: 'turn', seat: nxt, phase: 'ROLL', round: state.round });
}

/** Điểm tiến độ dùng để phá hòa: số quân trong cột đích, rồi tổng quãng đường */
export function progressScore(state: MatchState, seat: Seat): number {
  const L = getMap(state.mapId).loopLength;
  let home = 0, dist = 0;
  for (const p of state.pieces) {
    if (p.seat !== seat) continue;
    if (p.prog >= L) home += 1;
    if (p.prog >= 0) dist += p.prog + 1;
  }
  return home * 1000 + dist;
}

function finishMatch(state: MatchState, reason: NonNullable<MatchState['endReason']>, events: GameEvent[]) {
  const rest = state.seats
    .filter((s) => s.active && !state.ranking.includes(s.seat) && !state.left.includes(s.seat))
    .map((s) => s.seat)
    .sort((a, b) => progressScore(state, b) - progressScore(state, a));
  state.ranking = [...state.ranking, ...rest, ...[...state.left].reverse()];
  state.status = 'finished';
  state.endReason = reason;
  events.push({ type: 'match_ended', reason, ranking: [...state.ranking] });
}

function checkEnd(state: MatchState, events: GameEvent[]): boolean {
  const playing = state.seats.filter((s) => isPlaying(state, s.seat));
  const activeCount = state.seats.filter((s) => s.active).length;
  if (state.config.stopOnFirstWinner && state.ranking.length > 0) {
    finishMatch(state, 'first-winner', events);
    return true;
  }
  if (playing.length <= 1) {
    const reason = state.ranking.length >= activeCount - 1 && state.left.length === 0 ? 'all-done' : 'last-standing';
    finishMatch(state, reason, events);
    return true;
  }
  return false;
}

export function apply(state: MatchState, action: Action): ApplyResult {
  if (state.status !== 'playing') throw new IllegalActionError('MATCH_FINISHED');
  const s = clone(state);
  const events: GameEvent[] = [];

  if (action.type === 'timeup') {
    finishMatch(s, 'time', events);
  } else if (action.type === 'forfeit') {
    if (!isPlaying(s, action.seat)) throw new IllegalActionError('ILLEGAL_ACTION', 'Ghế không còn trong trận');
    s.left.push(action.seat);
    for (const p of s.pieces) if (p.seat === action.seat) p.prog = -1;
    if (!checkEnd(s, events) && s.turn.seat === action.seat) advanceTurn(s, events);
  } else if (action.type === 'roll') {
    if (s.turn.phase !== 'ROLL') throw new IllegalActionError('WRONG_PHASE');
    const seat = s.turn.seat;
    const r = rollDie(s.rng);
    s.rng = r.state;
    const d = r.value;
    const sixes = d === 6 ? s.turn.sixes + 1 : 0;
    s.stats[seat].sixes += d === 6 ? 1 : 0;
    events.push({ type: 'rolled', seat, value: d, sixes });
    if (sixes >= 3) {
      events.push({ type: 'triple_six', seat });
      advanceTurn(s, events);
    } else {
      const legal = movablePieces(s, seat, d);
      if (legal.length === 0) {
        events.push({ type: 'no_moves', seat, value: d });
        advanceTurn(s, events);
      } else {
        s.turn = { seat, phase: 'MOVE', dice: d, sixes, legal };
        events.push({ type: 'turn', seat, phase: 'MOVE', round: s.round });
      }
    }
  } else if (action.type === 'move') {
    if (s.turn.phase !== 'MOVE') throw new IllegalActionError('WRONG_PHASE');
    if (!s.turn.legal.includes(action.pieceId)) throw new IllegalActionError('ILLEGAL_ACTION', 'Quân không đi được');
    const seat = s.turn.seat;
    const d = s.turn.dice as number;
    const map = getMap(s.mapId);
    const L = map.loopLength;
    const piece = s.pieces[action.pieceId];
    const to = targetProg(state, state.pieces[action.pieceId], d) as number;
    const from = piece.prog;
    const path: number[] = [];
    if (from === -1) path.push(0);
    else for (let q = from + 1; q <= to; q++) path.push(q);
    piece.prog = to;
    s.stats[seat].distance += from === -1 ? 0 : to - from;
    s.moveCount += 1;
    events.push({ type: 'moved', seat, pieceId: piece.id, from, to, spawn: from === -1 || undefined, path });
    if (to < L) {
      const idx = tileIndex(map, seat, to);
      const victim = s.pieces.find(
        (p) => p.id !== piece.id && p.seat !== seat && p.prog >= 0 && p.prog < L && tileIndex(map, p.seat, p.prog) === idx,
      );
      if (victim) {
        events.push({ type: 'captured', seat, victimSeat: victim.seat, pieceId: victim.id, fromProg: victim.prog });
        victim.prog = -1;
        s.stats[seat].captures += 1;
        s.stats[victim.seat].captured += 1;
      }
    } else {
      events.push({ type: 'entered_home', seat, pieceId: piece.id, step: to - (L - 1) });
    }
    let finished = false;
    if (hasWon(s, seat)) {
      s.ranking.push(seat);
      events.push({ type: 'finished', seat, rank: s.ranking.length });
      finished = true;
    }
    const ended = checkEnd(s, events);
    if (!ended) {
      if (d === 6 && !finished) {
        s.turn = { seat, phase: 'ROLL', dice: null, sixes: s.turn.sixes, legal: [] };
        s.turnCount += 1;
        events.push({ type: 'extra_turn', seat });
        events.push({ type: 'turn', seat, phase: 'ROLL', round: s.round });
      } else advanceTurn(s, events);
    }
  } else {
    throw new IllegalActionError('ILLEGAL_ACTION');
  }

  s.version += 1;
  s.eventSeq += events.length;
  return { state: s, events };
}

/** Kiểm tra hành động của một ghế có đang được phép không (server dùng trước khi apply) */
export function validateAction(state: MatchState, seat: Seat, action: Action): void {
  if (state.status !== 'playing') throw new IllegalActionError('MATCH_FINISHED');
  if (action.type === 'forfeit' || action.type === 'timeup') throw new IllegalActionError('ILLEGAL_ACTION');
  if (state.turn.seat !== seat) throw new IllegalActionError('NOT_YOUR_TURN');
  if (action.type === 'roll' && state.turn.phase !== 'ROLL') throw new IllegalActionError('WRONG_PHASE');
  if (action.type === 'move') {
    if (state.turn.phase !== 'MOVE') throw new IllegalActionError('WRONG_PHASE');
    if (!state.turn.legal.includes(action.pieceId)) throw new IllegalActionError('ILLEGAL_ACTION');
  }
}
