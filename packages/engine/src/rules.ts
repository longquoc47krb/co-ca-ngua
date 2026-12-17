import { CHARACTERS, DEFAULT_MAP_ID, ITEMS, ITEM_RULES, type AbilityDef } from '@ccn/content';
import { getMap, tileIndex } from './map';
import { deriveState, randomInt, rollDie, seedState } from './rng';
import { isShielded, itemOptionsFor, pushTarget, skillOf, skillOptionFor, type ItemOption, type SkillOption } from './skills';
import {
  type Action, type ApplyResult, type GameEvent, type MapDef, type MatchState, type Piece, type RuleConfig,
  type Seat, SEATS, COLORS, IllegalActionError,
} from './types';

export interface CreateMatchOptions {
  seats: Seat[]; // các ghế có người/bot
  mapId?: string;
  config: RuleConfig;
  seed: number | string; // xem seedState()
  characters?: Partial<Record<Seat, string>>;
  items?: boolean;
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
  const state: MatchState = {
    version: 0,
    eventSeq: 0,
    mapId: opts.mapId ?? DEFAULT_MAP_ID,
    config: opts.config,
    seats: SEATS.map((seat) => ({ seat, color: COLORS[seat], active: active.includes(seat) })),
    pieces,
    turn: freshTurn(startSeat),
    characters: Object.fromEntries(active.flatMap((seat) => {
      const id = opts.characters?.[seat];
      if (id && !CHARACTERS[id]) throw new Error(`Không có nhân vật ${id}`);
      return id ? [[seat, id]] : [];
    })),
    cooldowns: { 0: 0, 1: 0, 2: 0, 3: 0 },
    effects: [],
    round: 1,
    turnCount: 1,
    moveCount: 0,
    ranking: [],
    status: 'playing',
    left: [],
    itemsOn: opts.items ?? false,
    inventory: { 0: [], 1: [], 2: [], 3: [] },
    boxes: [],
    boxDue: [],
    traps: [],
    loot: deriveState(seedState(opts.seed)),
    rng: first.state,
    stats,
  };
  if (state.itemsOn) for (let i = 0; i < ITEM_RULES.boxes; i++) spawnBox(state);
  return state;
}

function lootInt(state: MatchState, n: number): number {
  const r = randomInt(state.loot, n);
  state.loot = r.state;
  return r.value;
}

/** Đặt một hộp lên ô trống ngẫu nhiên (không đặt ở ô xuất quân). */
function spawnBox(state: MatchState, events?: GameEvent[]) {
  const map = getMap(state.mapId);
  const taken = new Set([...state.boxes, ...state.pieces.filter((p) => p.prog >= 0 && p.prog < map.loopLength).map((p) => tileIndex(map, p.seat, p.prog))]);
  const free = map.tiles.map((t, i) => (t.type === 'spawn' || taken.has(i) ? -1 : i)).filter((i) => i >= 0);
  if (!free.length) return;
  const tile = free[lootInt(state, free.length)];
  state.boxes.push(tile);
  events?.push({ type: 'box_spawned', tile });
}

const freshTurn = (seat: Seat): MatchState['turn'] =>
  ({ seat, phase: 'ROLL', dice: null, sixes: 0, legal: [], natural: null, priorSixes: 0, skillUsed: false, itemUsed: false });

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
  if (at && isShielded(state, at.id)) return null; // quân có khiên không bị đá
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

/** Kỹ năng ghế đang đi dùng được lúc này (kèm mục tiêu), hoặc null. */
export const skillOption = (state: MatchState): SkillOption | null =>
  skillOptionFor(state, (dice) => movablePieces(state, state.turn.seat, dice));

/** Vật phẩm ghế đang đi dùng được lúc này. */
export const itemOptions = (state: MatchState): ItemOption[] =>
  itemOptionsFor(state, (dice) => movablePieces(state, state.turn.seat, dice));

export function legalActions(state: MatchState, seat: Seat): Action[] {
  if (state.status !== 'playing' || state.turn.seat !== seat) return [];
  const option = skillOption(state);
  const skills: Action[] = !option ? [] : option.targets ? option.targets.map((target) => ({ type: 'use_skill', target })) : [{ type: 'use_skill' }];
  for (const o of itemOptions(state)) {
    if (o.targets) skills.push(...o.targets.map((target): Action => ({ type: 'use_item', slot: o.slot, target })));
    else skills.push({ type: 'use_item', slot: o.slot });
  }
  if (state.turn.phase === 'ROLL') return [{ type: 'roll' }, ...skills];
  const moves: Action[] = state.turn.legal.map((pieceId) => ({ type: 'move', pieceId }));
  return [...(moves.length ? moves : [{ type: 'pass' } as Action]), ...skills];
}

function clone(state: MatchState): MatchState {
  return {
    ...state,
    seats: state.seats.map((s) => ({ ...s })),
    pieces: state.pieces.map((p) => ({ ...p })),
    turn: { ...state.turn, legal: [...state.turn.legal] },
    ranking: [...state.ranking],
    left: [...state.left],
    cooldowns: { ...state.cooldowns },
    effects: state.effects.map((e) => ({ ...e })),
    inventory: Object.fromEntries(Object.entries(state.inventory).map(([k, v]) => [k, [...v]])),
    boxes: [...state.boxes],
    boxDue: [...state.boxDue],
    traps: state.traps.map((t) => ({ ...t })),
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
  state.turn = freshTurn(nxt);
  state.turnCount += 1;
  // đầu lượt của một ghế: hồi kỹ năng và trừ hạn khiên của ghế đó
  if (state.cooldowns[nxt] > 0) state.cooldowns[nxt] -= 1;
  state.effects = state.effects.filter((e) => {
    if (state.pieces[e.pieceId].seat !== nxt || --e.turns > 0) return true;
    events.push({ type: 'shield_ended', pieceId: e.pieceId });
    return false;
  });
  while (state.boxDue.length && state.boxDue[0] <= state.turnCount) {
    state.boxDue.shift();
    spawnBox(state, events);
  }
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

/** Xử lý sau khi biết mặt xúc xắc (tung lần đầu hoặc tung lại). */
function resolveRoll(s: MatchState, seat: Seat, d: number, events: GameEvent[]) {
  const sixes = d === 6 ? s.turn.priorSixes + 1 : 0;
  s.stats[seat].sixes += d === 6 ? 1 : 0;
  events.push({ type: 'rolled', seat, value: d, sixes });
  if (sixes >= 3) {
    events.push({ type: 'triple_six', seat });
    advanceTurn(s, events);
    return;
  }
  const legal = movablePieces(s, seat, d);
  s.turn = { ...s.turn, phase: 'MOVE', dice: d, natural: d, sixes, legal };
  // không có nước đi nhưng còn kỹ năng cứu được thì để người chơi quyết định
  if (legal.length === 0 && !skillOption(s) && !itemOptions(s).length) {
    events.push({ type: 'no_moves', seat, value: d });
    advanceTurn(s, events);
    return;
  }
  events.push({ type: 'turn', seat, phase: 'MOVE', round: s.round });
}

function checkTarget(targets: number[] | null, target: number | undefined) {
  if (targets ? target === undefined || !targets.includes(target) : target !== undefined) {
    throw new IllegalActionError('ILLEGAL_ACTION', 'Mục tiêu không hợp lệ');
  }
}

function applySkill(s: MatchState, target: number | undefined, events: GameEvent[]) {
  const option = skillOption(s);
  if (!option) throw new IllegalActionError('ILLEGAL_ACTION', 'Chưa dùng được kỹ năng');
  checkTarget(option.targets, target);
  const seat = s.turn.seat;
  const skill = skillOf(s, seat)!;
  s.turn.skillUsed = true;
  s.cooldowns[seat] = skill.activation.cooldownTurns;
  events.push({ type: 'skill_used', seat, skillId: skill.id, target });
  applyEffects(s, skill, target, events);
}

function applyItem(s: MatchState, slot: number, target: number | undefined, events: GameEvent[]) {
  const option = itemOptions(s).find((o) => o.slot === slot);
  if (!option) throw new IllegalActionError('ILLEGAL_ACTION', 'Chưa dùng được vật phẩm');
  checkTarget(option.targets, target);
  const seat = s.turn.seat;
  s.inventory[seat].splice(slot, 1);
  s.turn.itemUsed = true;
  events.push({ type: 'item_used', seat, itemId: option.item.id, target });
  applyEffects(s, option.item, target, events);
}

function applyEffects(s: MatchState, def: AbilityDef, target: number | undefined, events: GameEvent[]) {
  const seat = s.turn.seat;
  for (const effect of def.effects) {
    if (effect.op === 'shield') {
      s.effects.push({ kind: 'shield', pieceId: target!, turns: effect.turns });
      events.push({ type: 'shielded', seat: s.pieces[target!].seat, pieceId: target! });
    } else if (effect.op === 'place_trap') {
      const tile = tileIndex(getMap(s.mapId), seat, s.pieces[target!].prog);
      s.traps.push({ tile, owner: seat, back: effect.back });
      events.push({ type: 'trap_placed', seat, tile });
    } else if (effect.op === 'move_by') {
      const piece = s.pieces[target!];
      const from = piece.prog;
      const to = pushTarget(s, piece, effect.steps)!;
      piece.prog = to;
      events.push({ type: 'pushed', seat: piece.seat, pieceId: piece.id, from, to, path: backPath(from, to) });
    } else if (effect.op === 'modify_die') {
      const from = s.turn.dice as number;
      s.turn.dice = from + effect.amount;
      s.turn.legal = movablePieces(s, seat, s.turn.dice);
      events.push({ type: 'die_changed', seat, from, to: s.turn.dice });
    } else {
      const r = rollDie(s.rng);
      s.rng = r.state;
      resolveRoll(s, seat, r.value, events);
    }
  }
}

const backPath = (from: number, to: number) => Array.from({ length: from - to }, (_, i) => from - 1 - i);

/** Quân vừa dừng trên đường vòng: nhặt hộp, rồi tới bẫy (thứ tự cố định). */
function landOn(s: MatchState, piece: Piece, events: GameEvent[]) {
  const map = getMap(s.mapId);
  const tile = tileIndex(map, piece.seat, piece.prog);
  const bag = s.inventory[piece.seat];
  const box = s.boxes.indexOf(tile);
  if (box >= 0 && bag.length < ITEM_RULES.capacity) {
    s.boxes.splice(box, 1);
    s.boxDue.push(s.turnCount + ITEM_RULES.respawnTurns);
    const ids = Object.keys(ITEMS);
    const itemId = ids[lootInt(s, ids.length)];
    bag.push(itemId);
    events.push({ type: 'item_gained', seat: piece.seat, itemId, tile });
  }
  const trap = s.traps.findIndex((t) => t.tile === tile && t.owner !== piece.seat);
  if (trap < 0) return;
  const { owner, back } = s.traps.splice(trap, 1)[0];
  const from = piece.prog;
  let to = from;
  if (!isShielded(s, piece.id)) {
    const occupied = (prog: number) => s.pieces.some((p) => p.id !== piece.id && p.prog >= 0 && p.prog < map.loopLength && tileIndex(map, p.seat, p.prog) === tileIndex(map, piece.seat, prog));
    let t = Math.max(0, from - back);
    while (t > 0 && occupied(t)) t--;
    if (!occupied(t)) to = t;
  }
  piece.prog = to;
  events.push({ type: 'trap_triggered', seat: piece.seat, owner, pieceId: piece.id, from, to, path: backPath(from, to) });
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
    s.effects = s.effects.filter((e) => s.pieces[e.pieceId].seat !== action.seat);
    s.inventory[action.seat] = [];
    s.traps = s.traps.filter((t) => t.owner !== action.seat);
    if (!checkEnd(s, events) && s.turn.seat === action.seat) advanceTurn(s, events);
  } else if (action.type === 'roll') {
    if (s.turn.phase !== 'ROLL') throw new IllegalActionError('WRONG_PHASE');
    const r = rollDie(s.rng);
    s.rng = r.state;
    s.turn.priorSixes = s.turn.sixes;
    resolveRoll(s, s.turn.seat, r.value, events);
  } else if (action.type === 'use_skill') {
    applySkill(s, action.target, events);
  } else if (action.type === 'use_item') {
    applyItem(s, action.slot, action.target, events);
  } else if (action.type === 'pass') {
    if (s.turn.phase !== 'MOVE' || s.turn.legal.length > 0) throw new IllegalActionError('ILLEGAL_ACTION', 'Vẫn còn nước đi');
    events.push({ type: 'no_moves', seat: s.turn.seat, value: s.turn.natural as number });
    advanceTurn(s, events);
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
        s.effects = s.effects.filter((e) => e.pieceId !== victim.id);
        s.stats[seat].captures += 1;
        s.stats[victim.seat].captured += 1;
      }
      landOn(s, piece, events);
    } else {
      s.effects = s.effects.filter((e) => e.pieceId !== piece.id);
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
      if (s.turn.natural === 6 && !finished) {
        // lượt thêm vẫn là lượt này: chuỗi số 6 và việc đã dùng kỹ năng được giữ nguyên
        s.turn = { ...freshTurn(seat), sixes: s.turn.sixes, skillUsed: s.turn.skillUsed, itemUsed: s.turn.itemUsed };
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
  if (action.type === 'use_skill') {
    const option = skillOption(state);
    if (!option || (option.targets ? !option.targets.includes(action.target as number) : action.target !== undefined)) throw new IllegalActionError('ILLEGAL_ACTION');
  }
  if (action.type === 'use_item') {
    const option = itemOptions(state).find((o) => o.slot === action.slot);
    if (!option || (option.targets ? !option.targets.includes(action.target as number) : action.target !== undefined)) throw new IllegalActionError('ILLEGAL_ACTION');
  }
  if (action.type === 'pass' && (state.turn.phase !== 'MOVE' || state.turn.legal.length > 0)) throw new IllegalActionError('ILLEGAL_ACTION');
}
