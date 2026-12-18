import { CHARACTERS, DEFAULT_MAP_ID, ITEMS, ITEM_RULES, type AbilityDef } from '@ccn/content';
import { getMap, tileIndex } from './map';
import { deriveState, randomInt, rollDie, seedState } from './rng';
import { isAsleep, isPaired, swapProgs, isShielded, itemOptionsFor, pushTarget, skillOf, skillOptionFor, type ItemOption, type SkillOption } from './skills';
import {
  type Action, type ApplyResult, type GameEvent, type MapDef, type MatchState, type Piece, type RuleConfig,
  type Seat, type MoveOption, SEATS, COLORS, IllegalActionError,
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
    mapId: opts.mapId ?? opts.config.mapId ?? DEFAULT_MAP_ID,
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

/**
 * Phần vòng của một đội: từ ô xuất quân của ghế đó tới ô xuất quân của ghế kế tiếp.
 * Trả về ghế sở hữu phần chứa ô `tile`.
 */
export function zoneOf(map: ReturnType<typeof getMap>, tile: number): Seat {
  const starts = Object.keys(map.players).map((k) => ({ seat: Number(k) as Seat, at: map.players[Number(k) as Seat].spawnIndex })).sort((a, b) => a.at - b.at);
  let owner = starts[starts.length - 1]!.seat; // ô trước ô xuất quân đầu tiên thuộc phần của ghế cuối (vòng quay lại)
  for (const s of starts) if (s.at <= tile) owner = s.seat;
  return owner;
}

/** Đặt một hộp lên ô trống ngẫu nhiên: không ở ô xuất quân, và mỗi đội có tối đa một hộp trong phần vòng của mình. */
function spawnBox(state: MatchState, events?: GameEvent[]) {
  const map = getMap(state.mapId);
  const taken = new Set([...state.boxes, ...state.pieces.filter((p) => p.prog >= 0 && p.prog < map.loopLength).map((p) => tileIndex(map, p.seat, p.prog))]);
  const crowded = new Set(state.boxes.map((t) => zoneOf(map, t)));
  const free = map.tiles.map((t, i) => (t.type === 'spawn' || taken.has(i) || crowded.has(zoneOf(map, i)) ? -1 : i)).filter((i) => i >= 0);
  if (!free.length) return;
  const tile = free[lootInt(state, free.length)];
  state.boxes.push(tile);
  events?.push({ type: 'box_spawned', tile });
}

const freshTurn = (seat: Seat): MatchState['turn'] =>
  ({ seat, phase: 'ROLL', dice: null, chain: 0, moves: [], legal: [], natural: null, priorChain: 0, bonus: false, reverse: false, skillUsed: false, itemUsed: false });

const gateProg = (loop: number) => loop - 1;
const hasMove = (s: MatchState, pieceId: number, die?: number) => s.turn.moves.some((m) => m.pieceId === pieceId && m.die === die);

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Một lần tung: `dice` là số còn dùng được, `natural` là mặt thật của cả lần tung. */
export interface Roll { dice: number[]; natural: number[]; reverse?: boolean }

const canSpawn = (state: MatchState, roll: Roll, die: number | undefined) => {
  const cfg = state.config;
  if (roll.natural.length === 1) return cfg.spawnRolls.includes(roll.dice[0]);
  // 2 viên: tốn cả hai, xét theo mặt thật
  if (die !== undefined || roll.dice.length !== 2) return false;
  const [a, b] = roll.natural;
  return a === b || cfg.spawnPairs.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
};

/** Đích của một quân khi dùng viên `die` (bỏ trống = tổng số còn lại), hoặc null nếu không hợp lệ. */
export function targetFor(state: MatchState, piece: Piece, roll: Roll, die?: number): number | null {
  const cfg = state.config;
  const map = getMap(state.mapId);
  const L = map.loopLength;
  const GATE = gateProg(L);
  const homeSteps = map.players[piece.seat].home.length;
  const last = L + homeSteps - 1;
  const p = piece.prog;
  const d = die === undefined ? sum(roll.dice) : roll.dice[die];
  if (d === undefined || isAsleep(state, piece.id)) return null;
  if (roll.reverse) {
    // đi lùi chỉ trên đường vòng và không lùi quá ô xuất quân
    const back = p - d;
    return p >= 0 && p < L && back >= 0 && canStop(state, piece, back) ? back : null;
  }
  let t: number;

  if (p === -1) {
    if (!canSpawn(state, roll, die)) return null;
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
  // chuồng chỉ tính tổng hai viên
  if (cfg.homeBySum && roll.natural.length === 2 && t > GATE && (die !== undefined || roll.dice.length !== 2)) return null;

  // Luật chặn: không vượt qua bất kỳ quân nào (kể cả quân mình)
  if (cfg.blocking && p >= 0) {
    for (let q = p + 1; q < t; q++) {
      if (piecesAt(state, piece.seat, q, piece.id).length) return null;
    }
  }
  return canStop(state, piece, t) ? t : null;
}

/** Dừng được ở `t`: một quân mình mỗi ô (hai nếu được ghép cặp, trong chuồng không chung bậc), không đè quân có khiên. */
function canStop(state: MatchState, piece: Piece, t: number): boolean {
  const L = getMap(state.mapId).loopLength;
  const own = piecesAt(state, piece.seat, t, piece.id).filter((x) => x.seat === piece.seat).length;
  if (own >= (state.config.pairs && t < L ? 2 : 1)) return false;
  return !victimsAt(state, piece.seat, t).some((x) => isShielded(state, x.id));
}

/** prog đích theo lần tung hiện tại của lượt. */
export function targetProg(state: MatchState, piece: Piece, die?: number): number | null {
  const { dice, natural, reverse } = state.turn;
  return dice && natural ? targetFor(state, piece, { dice, natural, reverse }, die) : null;
}

/** Quân đang đứng ở vị trí `prog` tính theo ghế `seat` (trên đường vòng: mọi màu cùng ô). */
function piecesAt(state: MatchState, seat: Seat, prog: number, except?: number): Piece[] {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  if (prog < L) {
    const tile = tileIndex(map, seat, prog);
    return state.pieces.filter((p) => p.id !== except && p.prog >= 0 && p.prog < L && tileIndex(map, p.seat, p.prog) === tile);
  }
  return state.pieces.filter((p) => p.id !== except && p.seat === seat && p.prog === prog);
}

/** Quân đối thủ bị đá nếu ghế `seat` dừng ở `prog`: mọi quân đứng lẻ; cặp thì an toàn. */
export function victimsAt(state: MatchState, seat: Seat, prog: number): Piece[] {
  if (prog >= getMap(state.mapId).loopLength) return [];
  const enemies = piecesAt(state, seat, prog).filter((p) => p.seat !== seat);
  return enemies.filter((p) => enemies.filter((o) => o.seat === p.seat).length === 1);
}

/** Mọi nước đi được với một lần tung. */
export function movesFor(state: MatchState, seat: Seat, roll: Roll): MoveOption[] {
  const out: MoveOption[] = [];
  const dies = roll.dice.length === 2 ? [0, ...(roll.dice[0] === roll.dice[1] ? [] : [1]), undefined] : [undefined];
  for (const pc of state.pieces) {
    if (pc.seat !== seat) continue;
    for (const die of dies) if (targetFor(state, pc, roll, die) !== null) out.push(die === undefined ? { pieceId: pc.id } : { pieceId: pc.id, die });
  }
  return out;
}

const piecesOf = (moves: MoveOption[]) => [...new Set(moves.map((m) => m.pieceId))];

/** Quân đi được nếu tung một viên ra `d` (dùng cho thử nghiệm). */
export const movablePieces = (state: MatchState, seat: Seat, d: number): number[] =>
  piecesOf(movesFor(state, seat, { dice: [d], natural: [d] }));

/** Thử trước xem cộng điểm hay đi lùi thì có nước nào không. */
const probe = (state: MatchState) => {
  const movesWith = (change: (roll: Roll) => Roll) => {
    const { seat, dice, natural } = state.turn;
    return !!dice && !!natural && movesFor(state, seat, change({ dice, natural })).length > 0;
  };
  return {
    movable: (amount: number) => movesWith((roll) => ({ ...roll, dice: roll.dice.map((d) => d + amount) })),
    reversible: () => movesWith((roll) => ({ ...roll, reverse: true })),
  };
};

/** Kỹ năng ghế đang đi dùng được lúc này (kèm mục tiêu), hoặc null. */
export const skillOption = (state: MatchState): SkillOption | null => skillOptionFor(state, probe(state));

/** Vật phẩm ghế đang đi dùng được lúc này. */
export const itemOptions = (state: MatchState): ItemOption[] => itemOptionsFor(state, probe(state));

/** Mọi cách dùng một kỹ năng hay vật phẩm. */
export function abilityChoices(o: Pick<ItemOption, 'targets' | 'targets2'>): { target?: number; target2?: number }[] {
  if (!o.targets) return [{}];
  if (!o.targets2) return o.targets.map((target) => ({ target }));
  return o.targets.flatMap((target) => o.targets2![target].map((target2) => ({ target, target2 })));
}

export function legalActions(state: MatchState, seat: Seat): Action[] {
  if (state.status !== 'playing' || state.turn.seat !== seat) return [];
  const option = skillOption(state);
  const skills: Action[] = !option ? [] : abilityChoices(option).map((choice) => ({ type: 'use_skill', ...choice }));
  for (const o of itemOptions(state)) {
    for (const choice of abilityChoices(o)) skills.push({ type: 'use_item', slot: o.slot, ...choice });
  }
  if (state.turn.phase === 'ROLL') return [{ type: 'roll' }, ...skills];
  const moves: Action[] = state.turn.moves.map((m) => ({ type: 'move', ...m }));
  return [...(moves.length ? moves : [{ type: 'pass' } as Action]), ...skills];
}

function clone(state: MatchState): MatchState {
  return {
    ...state,
    seats: state.seats.map((s) => ({ ...s })),
    pieces: state.pieces.map((p) => ({ ...p })),
    turn: { ...state.turn, legal: [...state.turn.legal], moves: [...state.turn.moves], dice: state.turn.dice && [...state.turn.dice] },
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
  // quân ngủ tỉnh dậy khi chủ của nó đi xong lượt
  state.effects = state.effects.filter((e) => {
    if (e.kind !== 'sleep' || state.pieces[e.pieceId].seat !== prev || --e.turns > 0) return true;
    events.push({ type: 'woke', pieceId: e.pieceId });
    return false;
  });
  if (nxt <= prev) state.round += 1;
  state.turn = freshTurn(nxt);
  state.turnCount += 1;
  // đầu lượt của một ghế: hồi kỹ năng và trừ hạn khiên của ghế đó
  if (state.cooldowns[nxt] > 0) state.cooldowns[nxt] -= 1;
  state.effects = state.effects.filter((e) => {
    if (e.kind !== 'shield' || state.pieces[e.pieceId].seat !== nxt || --e.turns > 0) return true;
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

function rollDice(s: MatchState): number[] {
  return Array.from({ length: s.config.dice }, () => {
    const r = rollDie(s.rng);
    s.rng = r.state;
    return r.value;
  });
}

const isExtra = (cfg: MatchState['config'], natural: number[]) =>
  natural.length === 2 ? natural[0] === natural[1] : cfg.extraRolls.includes(natural[0]);

function setDice(s: MatchState, seat: Seat, dice: number[]) {
  const moves = movesFor(s, seat, { dice, natural: s.turn.natural as number[], reverse: s.turn.reverse });
  s.turn = { ...s.turn, phase: 'MOVE', dice, moves, legal: piecesOf(moves) };
}

/** Xử lý sau khi biết mặt xúc xắc (tung lần đầu hoặc tung lại). */
function resolveRoll(s: MatchState, seat: Seat, values: number[], events: GameEvent[]) {
  const chain = isExtra(s.config, values) ? s.turn.priorChain + 1 : 0;
  s.stats[seat].sixes += values.filter((v) => v === 6).length;
  events.push({ type: 'rolled', seat, values, chain });
  if (chain >= 3) {
    events.push({ type: 'triple_extra', seat });
    advanceTurn(s, events);
    return;
  }
  s.turn = { ...s.turn, natural: values, chain, reverse: false, bonus: false };
  setDice(s, seat, values);
  // không có nước đi nhưng còn kỹ năng cứu được thì để người chơi quyết định
  if (s.turn.moves.length === 0 && !skillOption(s) && !itemOptions(s).length) {
    events.push({ type: 'no_moves', seat, values });
    advanceTurn(s, events);
    return;
  }
  events.push({ type: 'turn', seat, phase: 'MOVE', round: s.round });
}

/** Đã xong lần tung: tung tiếp nếu được thêm lượt, không thì sang người sau. */
function endRoll(s: MatchState, events: GameEvent[], finished: boolean) {
  const { seat, chain, bonus, skillUsed, itemUsed } = s.turn;
  if ((chain > 0 || bonus) && !finished) {
    // lượt thêm vẫn là lượt này: chuỗi thêm lượt và việc đã dùng kỹ năng được giữ nguyên
    s.turn = { ...freshTurn(seat), chain, skillUsed, itemUsed };
    s.turnCount += 1;
    events.push({ type: 'extra_turn', seat });
    events.push({ type: 'turn', seat, phase: 'ROLL', round: s.round });
  } else advanceTurn(s, events);
}

function allows(o: Pick<ItemOption, 'targets' | 'targets2'> | null | undefined, target: number | undefined, target2: number | undefined): boolean {
  return !!o && abilityChoices(o).some((c) => c.target === target && c.target2 === target2);
}

function applySkill(s: MatchState, target: number | undefined, target2: number | undefined, events: GameEvent[]) {
  const option = skillOption(s);
  if (!option) throw new IllegalActionError('ILLEGAL_ACTION', 'Chưa dùng được kỹ năng');
  if (!allows(option, target, target2)) throw new IllegalActionError('ILLEGAL_ACTION', 'Mục tiêu không hợp lệ');
  const seat = s.turn.seat;
  const skill = skillOf(s, seat)!;
  s.turn.skillUsed = true;
  s.cooldowns[seat] = skill.activation.cooldownTurns;
  events.push({ type: 'skill_used', seat, skillId: skill.id, target });
  applyEffects(s, skill, target, events, target2);
}

function applyItem(s: MatchState, slot: number, target: number | undefined, target2: number | undefined, events: GameEvent[]) {
  const option = itemOptions(s).find((o) => o.slot === slot);
  if (!option) throw new IllegalActionError('ILLEGAL_ACTION', 'Chưa dùng được vật phẩm');
  if (!allows(option, target, target2)) throw new IllegalActionError('ILLEGAL_ACTION', 'Mục tiêu không hợp lệ');
  const seat = s.turn.seat;
  s.inventory[seat].splice(slot, 1);
  s.turn.itemUsed = true;
  // mặt xúc xắc tự chọn hiện ra ở sự kiện `rolled`
  events.push({ type: 'item_used', seat, itemId: option.item.id, target: option.item.target === 'face' ? undefined : target });
  applyEffects(s, option.item, target, events, target2);
}

function applyEffects(s: MatchState, def: AbilityDef, target: number | undefined, events: GameEvent[], target2?: number) {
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
    } else if (effect.op === 'swap') {
      const own = s.pieces[target!], other = s.pieces[target2!];
      const [to, otherTo] = swapProgs(s, own, other, effect.range)!;
      events.push({ type: 'swapped', seat, pieceId: own.id, from: own.prog, to, otherId: other.id, otherFrom: other.prog, otherTo });
      own.prog = to;
      other.prog = otherTo;
    } else if (effect.op === 'sleep') {
      s.effects.push({ kind: 'sleep', pieceId: target!, turns: effect.turns });
      events.push({ type: 'slept', seat: s.pieces[target!].seat, pieceId: target! });
    } else if (effect.op === 'choose_die') {
      s.turn.priorChain = s.turn.chain;
      resolveRoll(s, seat, s.config.dice === 2 ? [target!, target2!] : [target!], events);
    } else if (effect.op === 'reverse') {
      s.turn.reverse = true;
      setDice(s, seat, s.turn.dice as number[]);
    } else if (effect.op === 'modify_die') {
      const from = s.turn.dice as number[];
      const to = from.map((d) => d + effect.amount);
      setDice(s, seat, to);
      events.push({ type: 'die_changed', seat, from, to });
    } else {
      resolveRoll(s, seat, rollDice(s), events);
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
  if (!isShielded(s, piece.id) && !isPaired(s, piece)) {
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
    s.turn.priorChain = s.turn.chain;
    resolveRoll(s, s.turn.seat, rollDice(s), events);
  } else if (action.type === 'use_skill') {
    applySkill(s, action.target, action.target2, events);
  } else if (action.type === 'use_item') {
    applyItem(s, action.slot, action.target, action.target2, events);
  } else if (action.type === 'pass') {
    if (s.turn.phase !== 'MOVE' || s.turn.moves.length > 0) throw new IllegalActionError('ILLEGAL_ACTION', 'Vẫn còn nước đi');
    events.push({ type: 'no_moves', seat: s.turn.seat, values: s.turn.natural as number[] });
    advanceTurn(s, events);
  } else if (action.type === 'move') {
    if (s.turn.phase !== 'MOVE') throw new IllegalActionError('WRONG_PHASE');
    if (!hasMove(s, action.pieceId, action.die)) throw new IllegalActionError('ILLEGAL_ACTION', 'Quân không đi được');
    const seat = s.turn.seat;
    const map = getMap(s.mapId);
    const L = map.loopLength;
    const piece = s.pieces[action.pieceId];
    const to = targetProg(state, state.pieces[action.pieceId], action.die) as number;
    const from = piece.prog;
    const path: number[] = [];
    if (from === -1) path.push(0);
    else if (to < from) path.push(...backPath(from, to));
    else for (let q = from + 1; q <= to; q++) path.push(q);
    piece.prog = to;
    s.stats[seat].distance += from === -1 ? 0 : Math.max(0, to - from);
    s.moveCount += 1;
    s.turn.reverse = false; // đi lùi chỉ tính cho một nước
    events.push({ type: 'moved', seat, pieceId: piece.id, from, to, spawn: from === -1 || undefined, path });
    if (to < L) {
      for (const victim of victimsAt(s, seat, to)) {
        events.push({ type: 'captured', seat, victimSeat: victim.seat, pieceId: victim.id, fromProg: victim.prog });
        victim.prog = -1;
        s.effects = s.effects.filter((e) => e.pieceId !== victim.id);
        s.stats[seat].captures += 1;
        s.stats[victim.seat].captured += 1;
        if (s.config.extraOnCapture) s.turn.bonus = true;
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
    if (!checkEnd(s, events)) {
      // còn một viên chưa dùng (chế độ 2 xúc xắc)
      const rest = action.die === undefined || finished ? [] : (s.turn.dice as number[]).filter((_, i) => i !== action.die);
      if (!rest.length) endRoll(s, events, finished);
      else {
        setDice(s, seat, rest);
        if (s.turn.moves.length) events.push({ type: 'turn', seat, phase: 'MOVE', round: s.round });
        else {
          events.push({ type: 'no_moves', seat, values: rest, partial: true });
          endRoll(s, events, false);
        }
      }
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
    if (!hasMove(state, action.pieceId, action.die)) throw new IllegalActionError('ILLEGAL_ACTION');
  }
  if (action.type === 'use_skill' && !allows(skillOption(state), action.target, action.target2)) throw new IllegalActionError('ILLEGAL_ACTION');
  if (action.type === 'use_item' && !allows(itemOptions(state).find((o) => o.slot === action.slot), action.target, action.target2)) throw new IllegalActionError('ILLEGAL_ACTION');
  if (action.type === 'pass' && (state.turn.phase !== 'MOVE' || state.turn.moves.length > 0)) throw new IllegalActionError('ILLEGAL_ACTION');
}
