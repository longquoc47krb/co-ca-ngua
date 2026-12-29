import { announce, cloneAnnounceMemory, emptyAnnounceMemory } from './announce';
import { BALANCE, CHARACTERS, DEFAULT_MAP_ID, ENERGY, ITEMS, ITEM_CONFIG, SKILLS, type AbilityDef } from '@ccn/content';
import { RARITIES, canBuy, shopCount, shopPriceFor, lootInt, rarityRank, claimTile, draftChoices, draftPickAllowed, emptyPity, endPersonalTurn, initialItemTiles, maybePityDraft, noteCaptured, resolveDraft, respawnTiles } from './items';
import { getMap, tileIndex } from './map';
import { targetsAllowed } from './targeting';
import { TEAM_POINTS, allied, hasWon, teamFinishedPieces, homePoints, teamOf, teamScore } from './teams';
import { deriveState, randomInt, rollDie, seedState } from './rng';
import { applyStatus, dropPieceStatuses, removeStatuses, tickStatuses, statusAmount, hasStatus } from './status';
import { rewindTarget, rivalSeats, ringDistance, ringTile, energyCap, levelForCaptures, levelOf, effectClass, dashVictimsOnTile, victimsOnTile, noKickTile, onSafeTile, frostVictims, phantomSpot, frostNearest, quakeVictims, rootCost, forcedBack, isAsleep, isPaired, lightningChain, onTrack, piecesOnTile, strideValid, swapProgs, isShielded, itemEnergyCost, itemOptionsFor, pushTarget, skillBlockReason, skillOf, skillOptionFor, zoneTiles, type ItemOption, type SkillOption } from './skills';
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
  /** phương án thử nghiệm: ghế → mã kỹ năng thay cho kỹ năng của nhân vật (chỉ dùng để mô phỏng/thử, không hiện ở giao diện) */
  skillOverrides?: Partial<Record<Seat, string>>;
}

export function createMatch(opts: CreateMatchOptions): MatchState {
  const active = [...opts.seats].sort((a, b) => a - b);
  if (active.length < 2 || active.length > 4) throw new Error('Cần 2–4 ghế');
  const first = randomInt(seedState(opts.seed), active.length);
  const startSeat = active[first.value];
  const pieces: Piece[] = [];
  for (const seat of SEATS) for (let k = 0; k < 4; k++) pieces.push({ id: seat * 4 + k, seat, prog: -1 });
  for (const p of pieces) if (active.includes(p.seat) && p.id % 4 < (opts.config.startPieces ?? 0)) p.prog = 0;
  const stats: MatchState['stats'] = {};
  for (const s of SEATS) stats[s] = { captures: 0, captured: 0, sixes: 0, distance: 0 };
  if (opts.config.teams && active.length !== 4) throw new Error('Đồng đội 2v2 cần đủ 4 ghế');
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
    skillOverrides: Object.fromEntries(Object.entries(opts.skillOverrides ?? {}).map(([seat, id]) => {
      if (!SKILLS[id as string]) throw new Error(`Không có kỹ năng ${id}`);
      return [seat, id];
    })),
    // hồi chiêu ban đầu; ghế đi đầu coi như đã qua đầu lượt đầu tiên nên giảm 1 như các ghế khác
    cooldowns: Object.fromEntries(SEATS.map((seat) => [seat, Math.max(0, BALANCE.skills.initialCooldown - (seat === startSeat ? 1 : 0))])),
    lastFrozen: {},
    energy: { 0: ENERGY.start, 1: ENERGY.start, 2: ENERGY.start, 3: ENERGY.start },
    effects: [],
    ccDr: {},
    announce: emptyAnnounceMemory(),
    round: 1,
    turnCount: 1,
    moveCount: 0,
    ranking: [],
    status: 'playing',
    left: [],
    itemsOn: opts.items ?? false,
    inventory: { 0: [], 1: [], 2: [], 3: [] },
    itemTiles: opts.items ? initialItemTiles(opts.mapId ?? opts.config.mapId ?? DEFAULT_MAP_ID) : [],
    draft: null,
    draftSeq: 0,
    pity: { 0: emptyPity(), 1: emptyPity(), 2: emptyPity(), 3: emptyPity() },
    progressHistory: { 0: [], 1: [], 2: [], 3: [] },
    traps: [],
    barriers: [],
    hist: { 0: [], 1: [], 2: [], 3: [] },
    zones: [],
    loot: deriveState(seedState(opts.seed)),
    rng: first.state,
    stats,
  };
  return state;
}

const freshTurn = (seat: Seat): MatchState['turn'] =>
  ({ seat, phase: 'ROLL', dice: null, chain: 0, moves: [], legal: [], natural: null, priorChain: 0, retries: 0, bonus: false, reverse: false, skillUsed: false, main: true, adjusted: false, used: [], pickups: 0, captures: 0, buys: 0 });

const gateProg = (loop: number) => loop - 1;
const hasMove = (s: MatchState, pieceId: number, die?: number) => s.turn.moves.some((m) => m.pieceId === pieceId && m.die === die);

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Một lần tung: `dice` là số còn dùng được, `natural` là mặt thật của cả lần tung. */
/** `adjusted`: xúc xắc đã được kỹ năng chỉnh ±1, nên quyền ra quân vẫn tính theo mặt gốc */
export interface Roll { dice: number[]; natural: number[]; reverse?: boolean; adjusted?: boolean }

const canSpawn = (state: MatchState, roll: Roll, die: number | undefined) => {
  const cfg = state.config;
  // chỉnh xúc xắc ±1 bằng kỹ năng không tạo thêm quyền ra quân: tính theo mặt gốc
  if (roll.natural.length === 1) return cfg.spawnRolls.includes(roll.adjusted ? roll.natural[0] : roll.dice[0]);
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
  let d = die === undefined ? sum(roll.dice) : roll.dice[die];
  if (d === undefined || isAsleep(state, piece.id) || hasStatus(state, piece.id, 'stasis')) return null;
  const ghost = state.turn?.ghost === 'all' || (Array.isArray(state.turn?.ghost) && state.turn.ghost.includes(piece.id));
  // Chậm: mỗi nước đi ngắn hơn (không ảnh hưởng ra quân và đi lùi), ít nhất còn 1 bước
  if (!roll.reverse && piece.prog >= 0 && hasStatus(state, piece.id, 'slow')) d = Math.max(1, d - statusAmount(state, piece.id, 'slow'));
  // Hàn Ấn: nước đi đầu tiên trên đường đua giảm quãng đường, tối thiểu 1 ô (không đụng tới ra quân hay lên chuồng)
  if (!roll.reverse && piece.prog >= 0 && piece.prog < GATE && hasStatus(state, piece.id, 'frost_mark')) d = Math.max(1, Math.floor((d * (100 - statusAmount(state, piece.id, 'frost_mark'))) / 100));
  // Rễ cổ thụ: mỗi ô của đối thủ tốn thêm điểm di chuyển, hết điểm thì dừng ở ô hợp lệ cuối cùng
  const walked = piece.prog >= 0 && piece.prog < L && state.zones?.length ? rootedSteps(state, piece, d, roll.reverse ? -1 : 1) : d;
  const rooted = walked < d;
  d = walked;
  if (rooted && d < 1) return null;
  if (roll.reverse) {
    // đi lùi chỉ trên đường vòng và không lùi quá ô xuất quân
    const back = p - d;
    return p >= 0 && p < L && back >= 0 && canStop(state, piece, back) ? back : null;
  }
  let t: number;

  if (p === -1) {
    if (!canSpawn(state, roll, die)) return null;
    t = 0;
  } else if (p <= GATE) {
    // từ đường đua đi thẳng qua cửa: điểm dư sau cửa thành số bậc; quá bậc cao nhất thì không đi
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
  // Cổng chuồng còn khóa thì không quân nào từ đường vòng vào được; quân đang đứng ngay trước cổng coi như đã đủ điều kiện
  if (cfg.homeGate && p >= 0 && p < GATE && t >= L && !state.gates?.[piece.seat]) return null;
  // xúc xắc đã chỉnh chỉ dùng cho quân trên đường chạy: không lên chuồng, không đi trong chuồng
  if (roll.adjusted && p >= 0 && t >= L) return null;
  // chuồng chỉ tính tổng hai viên
  if (cfg.homeBySum && roll.natural.length === 2 && t > GATE && (die !== undefined || roll.dice.length !== 2)) return null;

  // Luật chặn: không vượt qua bất kỳ quân nào (kể cả quân mình)
  if (cfg.blocking && p >= 0 && !ghost) {
    for (let q = p + 1; q < t; q++) {
      // đồng đội không chặn nhau
      if (piecesAt(state, piece.seat, q, piece.id).some((x) => x.seat === piece.seat || !allied(state, x.seat, piece.seat))) return null;
    }
  }
  // chướng ngại của đối thủ: không đi qua, không dừng ở đó
  if (!ghost && state.barriers?.length && p >= 0) {
    for (let q = p + 1; q <= t && q < L; q++) {
      const tile = tileIndex(map, piece.seat, q);
      if (state.barriers.some((b) => b.tile === tile && !allied(state, b.owner, piece.seat))) return null;
    }
  }
  if (canStop(state, piece, t)) return t;
  if (rooted && p >= 0) for (let q = t - 1; q > p; q--) if (canStop(state, piece, q)) return q;
  return null;
}

/** Số ô thật sự đi được với `points` điểm di chuyển khi trên đường có rễ (ngoài đường đua mỗi bước tốn 1). */
function rootedSteps(state: MatchState, piece: Piece, points: number, dir: 1 | -1): number {
  const map = getMap(state.mapId), L = map.loopLength;
  let left = points, steps = 0;
  while (left > 0) {
    const q = piece.prog + dir * (steps + 1);
    const cost = q >= 0 && q < L ? rootCost(state, piece.seat, tileIndex(map, piece.seat, q)) : 1;
    if (cost > left) break;
    left -= cost;
    steps += 1;
  }
  return steps;
}

/** Mức phản chấn của khiên trên quân (0 = khiên thường). */
const counterOf = (state: Pick<MatchState, 'effects'>, pieceId: number): number =>
  state.effects.find((e) => e.kind === 'shield' && e.pieceId === pieceId)?.amount ?? 0;

/** Số quân cùng màu tối đa trên một ô đường vòng (hai quân trở lên thì an toàn). */
const MAX_STACK = 3;

/** Dừng được ở `t`: tối đa MAX_STACK quân mình mỗi ô đường vòng (ở chuồng và đường về đích: một). Khiên không chặn đường. */
function canStop(state: MatchState, piece: Piece, t: number): boolean {
  const L = getMap(state.mapId).loopLength;
  // 2v2: không dừng chung ô với quân đồng đội (không thêm cơ chế chồng quân). Ngoại lệ không gây kẹt:
  // ô ra quân của mình (đồng đội đỗ ở đó vẫn không chặn được việc ra quân) và ô an toàn (đã là ô đứng chung).
  if (state.config.teams && t < L && t !== 0 && !noKickTile(state, tileIndex(getMap(state.mapId), piece.seat, t))
    && piecesAt(state, piece.seat, t, piece.id).some((x) => x.seat !== piece.seat && allied(state, x.seat, piece.seat))) return false;
  const own = piecesAt(state, piece.seat, t, piece.id).filter((x) => x.seat === piece.seat).length;
  return own < (state.config.pairs && t < L ? MAX_STACK : 1);
}

/** prog đích theo lần tung hiện tại của lượt. */
export function targetProg(state: MatchState, piece: Piece, die?: number): number | null {
  const { dice, natural, reverse, adjusted } = state.turn;
  return dice && natural ? targetFor(state, piece, { dice, natural, reverse, adjusted }, die) : null;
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

/** Quân đối thủ bị đá nếu ghế `seat` dừng ở `prog`: mọi quân đứng lẻ; cặp hoặc quân ở ô ra quân của chính mình thì an toàn. */
export function victimsAt(state: MatchState, seat: Seat, prog: number): Piece[] {
  if (prog >= getMap(state.mapId).loopLength) return [];
  if (noKickTile(state, tileIndex(getMap(state.mapId), seat, prog))) return [];
  const enemies = piecesAt(state, seat, prog).filter((p) => !allied(state, p.seat, seat));
  // quân đứng ở ô ra quân của chính nó (prog 0) được bảo vệ
  return enemies.filter((p) => p.prog !== 0 && !hasStatus(state, p.id, 'stasis') && enemies.filter((o) => o.seat === p.seat).length === 1);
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
    targetOf: (piece: Piece, die?: number) => targetProg(state, piece, die),
    movable: (amount: number, die?: number, adjusted?: boolean) => movesWith((roll) => ({ ...roll, adjusted: adjusted || roll.adjusted, dice: roll.dice.map((d, i) => (die === undefined || i === die ? d + amount : d)) })),
    tunable: (amount: number, die: number) => movesWith(({ dice }) => { const next = dice.map((d, i) => (i === die ? d + amount : d)); return { dice: next, natural: next }; }),
    reversible: (max?: number) => movesWith((roll) => ({ ...roll, reverse: true, dice: max ? roll.dice.map((d) => Math.min(d, max)) : roll.dice })),
  };
};

/** Kỹ năng ghế đang đi dùng được lúc này (kèm mục tiêu), hoặc null. */
export const skillOption = (state: MatchState): SkillOption | null => skillOptionFor(state, probe(state));
export const skillWhy = (state: MatchState): string | null => skillBlockReason(state, probe(state));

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
  if (state.draft) return draftChoices(state).map((c) => ({ type: 'draft_pick' as const, draftId: state.draft!.id, ...c }));
  if (state.turn.fate) return state.turn.fate.map((_, index) => ({ type: 'pick_fate' as const, index }));
  const option = skillOption(state);
  const skills: Action[] = !option ? [] : abilityChoices(option).map((choice) => ({ type: 'use_skill', ...choice }));
  for (const o of itemOptions(state)) {
    for (const choice of abilityChoices(o)) skills.push({ type: 'use_item', slot: o.slot, ...choice });
  }
  if (state.turn.phase === 'ROLL') return [{ type: 'roll' }, ...skills];
  const moves: Action[] = state.turn.moves.map((m) => ({ type: 'move', ...m }));
  return [...(moves.length ? moves : [{ type: 'pass' } as Action]), ...skills];
}

/** Lên cấp khi tổng số quân đá đạt mốc: nâng trần năng lượng và hồi đúng phần trần mới. */
function levelCheck(s: MatchState, seat: Seat, events: GameEvent[]) {
  const now = levelOf(s, seat);
  const before = levelForCaptures(s.stats[seat].captures - 1);
  if (now <= before) return;
  const base = s.characters?.[seat] ? SKILLS[s.skillOverrides?.[seat] ?? CHARACTERS[s.characters[seat]].skill] : null;
  const gain = (base?.levels ?? []).slice(before, now).map((l) => l.text);
  events.push({ type: 'level_up', seat, level: now, cap: energyCap(s, seat), ...(gain.length ? { gain } : {}) });
  gainEnergy(s, seat, (now - before) * ENERGY.levels.capPerLevel, 'level', events);
}

/** Cộng năng lượng (không vượt mức tối đa); không phát sự kiện nếu không đổi. */
/** Số năng lượng bị rút khi hút `percent`% năng lượng hiện có: làm tròn, tối thiểu 1 nếu còn năng lượng. */
export function drainAmount(energy: number, percent: number): number {
  if (energy <= 0) return 0;
  return Math.min(energy, Math.max(1, Math.round((energy * percent) / 100)));
}

/** Kỹ năng rút `percent`% năng lượng hiện có của `victim`; có `to` thì chuyển cho ghế đó (hút), không thì mất luôn (tiêu hao). */
function drainEnergy(s: MatchState, victim: Seat, percent: number, pieceId: number, events: GameEvent[], to?: Seat) {
  const take = drainAmount(s.energy?.[victim] ?? 0, percent);
  if (take <= 0) return;
  s.energy[victim] -= take;
  events.push({ type: 'energy', seat: victim, amount: -take, total: s.energy[victim], reason: 'stolen', drainPiece: pieceId });
  if (to !== undefined) gainEnergy(s, to, take, 'steal', events);
}

function gainEnergy(s: MatchState, seat: Seat, amount: number, reason: 'turn' | 'spawn' | 'capture' | 'captured' | 'goal' | 'item' | 'level' | 'steal' | 'bounty' | 'leader', events: GameEvent[]) {
  const total = Math.min(energyCap(s, seat), (s.energy[seat] ?? 0) + amount);
  const gained = total - (s.energy[seat] ?? 0);
  s.energy[seat] = total;
  if (gained > 0) events.push({ type: 'energy', seat, amount: gained, total, reason });
}

function clone(state: MatchState): MatchState {
  return {
    ...state,
    seats: state.seats.map((s) => ({ ...s })),
    pieces: state.pieces.map((p) => ({ ...p })),
    turn: { ...state.turn, legal: [...state.turn.legal], moves: [...state.turn.moves], dice: state.turn.dice && [...state.turn.dice], fate: state.turn.fate?.map((f) => [...f]), stride: state.turn.stride && { ...state.turn.stride } },
    ranking: [...state.ranking],
    left: [...state.left],
    cooldowns: { ...state.cooldowns },
    lastFrozen: { ...state.lastFrozen },
    energy: { ...state.energy },
    effects: state.effects.map((e) => ({ ...e })),
    ccDr: Object.fromEntries(Object.entries(state.ccDr ?? {}).map(([k, v]) => [k, { ...v }])),
    inventory: Object.fromEntries(Object.entries(state.inventory).map(([k, v]) => [k, [...v]])),
    itemTiles: state.itemTiles.map((t) => ({ ...t })),
    itemUses: state.itemUses && Object.fromEntries(Object.entries(state.itemUses).map(([k, v]) => [k, { ...v }])),
    announce: cloneAnnounceMemory(state.announce),
    draft: state.draft && { ...state.draft, choices: [...state.draft.choices], resume: state.draft.resume && { ...state.draft.resume } },
    pity: Object.fromEntries(Object.entries(state.pity).map(([k, v]) => [k, { ...v }])),
    progressHistory: Object.fromEntries(Object.entries(state.progressHistory).map(([k, v]) => [k, [...v]])),
    traps: state.traps.map((t) => ({ ...t })),
    barriers: (state.barriers ?? []).map((b) => ({ ...b })),
    hist: Object.fromEntries(Object.entries(state.hist ?? {}).map(([k, v]) => [k, v.map((x) => [...x])])),
    zones: (state.zones ?? []).map((z) => ({ ...z, tiles: [...z.tiles] })),
    ...(state.gates && { gates: { ...state.gates } }),
    stats: Object.fromEntries(Object.entries(state.stats).map(([k, v]) => [k, { ...v }])) as MatchState['stats'],
  };
}

/** Đã xong phần của mình: về hạng (FFA) hoặc đưa đủ 4 quân về đích (2v2: bỏ lượt, vẫn là người trong đội). */
const isDone = (state: MatchState, seat: Seat) =>
  state.ranking.includes(seat) || state.left.includes(seat) || (state.config.teams && hasWon(state, seat));
const isPlaying = (state: MatchState, seat: Seat) =>
  state.seats[seat].active && !isDone(state, seat);


function nextSeat(state: MatchState, from: Seat): Seat {
  for (let i = 1; i <= 4; i++) {
    const s = ((from + i) % 4) as Seat;
    if (isPlaying(state, s)) return s;
  }
  return from;
}

/** Bẫy hết hạn khi sang vòng mới. */
function expireBarriers(state: MatchState, events: GameEvent[]) {
  state.barriers = (state.barriers ?? []).filter((b) => {
    if (b.expires >= state.round) return true;
    events.push({ type: 'barrier_expired', tile: b.tile });
    return false;
  });
}
/** Bẫy không đặt `lifetimeRounds` thì chỉ mất khi có người đạp phải (hoặc bị gỡ/chủ bỏ cuộc). */
const PERMANENT_ROUNDS = 1_000_000;
function expireTraps(state: MatchState, events: GameEvent[]) {
  state.traps = state.traps.filter((t) => {
    if (t.expires >= state.round) return true;
    events.push({ type: 'trap_expired', seat: t.owner, tile: t.tile });
    return false;
  });
}

/** Vùng cấm hết hạn khi tới lượt chủ vùng đủ số lần. */
function expireZones(state: MatchState, seat: Seat, events: GameEvent[]) {
  state.zones = (state.zones ?? []).filter((z) => {
    if (z.owner !== seat || --z.turns > 0) return true;
    events.push({ type: 'zone_expired', seat });
    return false;
  });
}

function advanceTurn(state: MatchState, events: GameEvent[]) {
  const prev = state.turn.seat;
  endPersonalTurn(state, prev, events);
  const nxt = nextSeat(state, prev);
  // quân ngủ tỉnh dậy khi chủ của nó đi xong lượt
  tickStatuses(state, prev, 'owner_turn_end', events);
  if (nxt <= prev) { state.round += 1; respawnTiles(state, events); expireTraps(state, events); expireBarriers(state, events); }
  state.turn = freshTurn(nxt);
  state.turnCount += 1;
  // đầu lượt của ghế: ghi lại chỗ đứng để Đồng Hồ Ngược quay về
  state.hist[nxt] = [state.pieces.filter((p) => p.seat === nxt).map((p) => p.prog), ...(state.hist[nxt] ?? [])].slice(0, 3);
  // đầu lượt của một ghế: hồi kỹ năng và trừ hạn khiên của ghế đó
  if (state.cooldowns[nxt] > 0) state.cooldowns[nxt] -= 1;
  expireZones(state, nxt, events);
  gainEnergy(state, nxt, ENERGY.perTurn, 'turn', events);
  tickStatuses(state, nxt, 'owner_turn_start', events);
  maybePityDraft(state, nxt, events);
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

/** Điểm dẫn đầu: quân về đích và quãng đường các quân đã đi, cộng quân đã đá, trừ số lần bị đá (trọng số ở `ENERGY.leader`). */
export function leaderScore(state: MatchState, seat: Seat): number {
  const L = getMap(state.mapId).loopLength;
  const w = ENERGY.leader;
  let home = 0, dist = 0;
  for (const p of state.pieces) {
    if (p.seat !== seat || p.prog < 0) continue;
    dist += p.prog + 1;
    if (p.prog >= L) home += 1;
  }
  const st = state.stats[seat];
  return home * w.home + dist * w.distance + (st?.captures ?? 0) * w.capture - (st?.captured ?? 0) * w.captured;
}

/** Người dẫn đầu: điểm cao hơn mọi người còn chơi ít nhất `margin` điểm (hơn sát nút thì chưa ai là người dẫn đầu). */
export function isLeader(state: MatchState, seat: Seat): boolean {
  const mine = leaderScore(state, seat);
  const others = state.seats.filter((x) => x.seat !== seat && !state.ranking.includes(x.seat) && !state.left.includes(x.seat)).map((x) => leaderScore(state, x.seat));
  return others.length > 0 && others.every((v) => mine - v >= ENERGY.leader.margin);
}

function finishMatch(state: MatchState, reason: NonNullable<MatchState['endReason']>, events: GameEvent[], winner?: 0 | 1) {
  if (state.config.teams) {
    // hết giờ: đội đưa nhiều quân về đích hơn thắng; bằng nhau thì xét tiến độ, rồi điểm đội (không xét thành tích cá nhân)
    const progress = (t: 0 | 1) => state.seats.reduce((n, s) => (teamOf(s.seat) === t ? n + progressScore(state, s.seat) : n), 0);
    const win: 0 | 1 = winner ?? ((teamFinishedPieces(state, 1) - teamFinishedPieces(state, 0) || progress(1) - progress(0) || teamScore(state, 1) - teamScore(state, 0)) > 0 ? 1 : 0);
    const bySeat = (t: 0 | 1) => state.seats.filter((s) => s.active && teamOf(s.seat) === t && !state.left.includes(s.seat)).map((s) => s.seat)
      .sort((a, b) => (state.stats[b].score ?? 0) - (state.stats[a].score ?? 0) || a - b);
    state.ranking = [...bySeat(win), ...bySeat(win === 0 ? 1 : 0), ...[...state.left].reverse()];
    state.winnerTeam = win;
    state.status = 'finished';
    state.endReason = reason;
    events.push({ type: 'match_ended', reason, ranking: [...state.ranking] });
    return;
  }
  const rest = state.seats
    .filter((s) => s.active && !state.ranking.includes(s.seat) && !state.left.includes(s.seat))
    .map((s) => s.seat)
    // Tốc chiến kết thúc sớm: người chưa về xếp theo số quân đã đá, rồi mới tới tiến độ
    .sort((a, b) => (reason === 'top-home' ? state.stats[b].captures - state.stats[a].captures : 0) || progressScore(state, b) - progressScore(state, a));
  state.ranking = [...state.ranking, ...rest, ...[...state.left].reverse()];
  state.status = 'finished';
  state.endReason = reason;
  events.push({ type: 'match_ended', reason, ranking: [...state.ranking] });
}

function checkEnd(state: MatchState, events: GameEvent[]): boolean {
  if (state.config.endOnTopHome) {
    const map = getMap(state.mapId);
    const winner = state.pieces.find((p) => !state.left.includes(p.seat) && p.prog === map.loopLength - 1 + map.players[p.seat].home.length);
    if (winner) {
      if (!state.config.teams) {
        if (!state.ranking.includes(winner.seat)) { state.ranking.push(winner.seat); events.push({ type: 'finished', seat: winner.seat, rank: state.ranking.length }); }
        finishMatch(state, 'top-home', events);
      } else finishMatch(state, 'top-home', events, teamOf(winner.seat));
      return true;
    }
  }
  if (state.config.teams) {
    // đội thắng khi mọi người còn trong trận đã về hết; đội bỏ cuộc cả hai thì đội kia thắng
    for (const t of [0, 1] as const) {
      const alive = state.seats.filter((s) => teamOf(s.seat) === t && !state.left.includes(s.seat)).map((s) => s.seat);
      if (!alive.length) { finishMatch(state, 'last-standing', events, t === 0 ? 1 : 0); return true; }
      if (alive.every((s) => hasWon(state, s))) { finishMatch(state, 'all-done', events, t); return true; }
    }
    return false;
  }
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

/** Xúc xắc của lượt tung thường; chế độ thử nghiệm có thể ép giá trị cho ghế đang tung. */
function rollTurnDice(s: MatchState): number[] {
  const f = s.forcedDice;
  if (f && f.seat === s.turn.seat) {
    if (!f.sticky) s.forcedDice = null;
    return Array.from({ length: s.config.dice }, (_, i) => f.values[i] ?? f.values[0] ?? 1);
  }
  return rollDice(s);
}

function rollDice(s: MatchState): number[] {
  const dice = Array.from({ length: s.config.dice }, () => {
    const r = rollDie(s.rng);
    s.rng = r.state;
    return r.value;
  });
  return openingBoost(s, dice);
}

/**
 * Mở màn công bằng: vòng đầu, lần tung đầu của người chưa có quân nào ra có `openingBoostPct`% được đổi
 * thành mặt ra quân (1 hoặc 6; 2 viên thì đôi hoặc cặp 1-6). Dùng RNG của trận nên vẫn tái hiện được.
 */
function openingBoost(s: MatchState, dice: number[]): number[] {
  const pct = s.config.openingBoostPct ?? 0;
  const seat = s.turn.seat;
  if (!pct || s.round !== 1 || s.turn.chain !== 0 || s.turn.priorChain !== 0) return dice;
  if (Object.values(s.pieces).some((p) => p.seat === seat && p.prog !== -1)) return dice;
  const r = randomInt(s.rng, 100);
  s.rng = r.state;
  if (r.value >= pct) return dice;
  if (dice.length === 1) {
    const pick = randomInt(s.rng, s.config.spawnRolls.length);
    s.rng = pick.state;
    return [s.config.spawnRolls[pick.value]];
  }
  const options: [number, number][] = [...s.config.spawnPairs, [1, 1], [6, 6], [3, 3]].map(([a, b]) => [a, b]);
  const pick = randomInt(s.rng, options.length);
  s.rng = pick.state;
  return options[pick.value];
}

/** Hai viên là một cặp ra quân (vd 1 và 6), không kể thứ tự. */
const isSpawnPair = (cfg: MatchState['config'], [a, b]: number[]) => cfg.spawnPairs.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
/** Được thêm lượt. 1 xúc xắc: mặt trong `extraRolls`; 2 xúc xắc: đôi hoặc cặp ra quân (1 và 6). */
const isExtra = (cfg: MatchState['config'], natural: number[]) =>
  natural.length === 2 ? natural[0] === natural[1] || isSpawnPair(cfg, natural) : cfg.extraRolls.includes(natural[0]);

/** Mặt đặc biệt: được ra quân hoặc thêm lượt (với 2 xúc xắc hai việc này cùng một điều kiện). */
const isSpecial = (cfg: MatchState['config'], natural: number[]) =>
  isExtra(cfg, natural) || (natural.length === 1 && cfg.spawnRolls.includes(natural[0]));
/** Số lần tung liên tiếp ra mặt đặc biệt mà không đi được; tới mức này thì mất lượt. */
const MAX_SPECIAL_RETRIES = 3;

function setDice(s: MatchState, seat: Seat, dice: number[]) {
  const moves = movesFor(s, seat, { dice, natural: s.turn.natural as number[], reverse: s.turn.reverse, adjusted: s.turn.adjusted });
  s.turn = { ...s.turn, phase: 'MOVE', dice, moves, legal: piecesOf(moves) };
}

/**
 * ±1 chọn trước khi tung: chỉ chỉnh xúc xắc trong 1–6 và chỉ cho quân đang trên đường chạy (không ra quân, không lên chuồng;
 * quyền ra quân và lượt thưởng vẫn theo mặt gốc). Không có nước đi hợp lệ thì dùng kết quả gốc.
 */
function applyPendingDelta(s: MatchState, seat: Seat, values: number[], delta: number, events: GameEvent[]) {
  let to = values;
  for (const i of values.length === 2 ? [0, 1] : [0]) {
    const v = Math.min(6, Math.max(1, values[i] + delta));
    if (v !== values[i]) { to = values.map((d, k) => (k === i ? v : d)); break; }
  }
  if (to === values) { setDice(s, seat, values); return; }
  s.turn.adjusted = true;
  const trial = movesFor(s, seat, { dice: to, natural: values, adjusted: true });
  if (trial.length) {
    setDice(s, seat, to);
    events.push({ type: 'die_changed', seat, from: values, to });
  } else {
    s.turn.adjusted = false;
    setDice(s, seat, values);
    events.push({ type: 'adjust_failed', seat });
  }
}

function buyItem(s: MatchState, itemId: string, events: GameEvent[]) {
  const seat = s.turn.seat;
  const check = canBuy(s, seat, itemId);
  if (!check.ok) throw new IllegalActionError('ILLEGAL_ACTION', check.reason);
  const price = shopPriceFor(s, seat, ITEMS[itemId]);
  s.shop = { ...(s.shop ?? {}), [seat]: { count: shopCount(s, seat) + 1, last: s.round } };
  s.energy[seat] -= price;
  events.push({ type: 'energy', seat, amount: -price, total: s.energy[seat], reason: 'shop' });
  s.inventory[seat].push(itemId);
  s.turn.buys = (s.turn.buys ?? 0) + 1;
  events.push({ type: 'item_bought', seat, itemId, price });
  events.push({ type: 'item_gained', seat, itemId, tile: -1 });
}

/** Xử lý sau khi biết mặt xúc xắc (tung lần đầu hoặc tung lại). */
function resolveRoll(s: MatchState, seat: Seat, values: number[], events: GameEvent[]) {
  const chain = isExtra(s.config, values) ? s.turn.priorChain + 1 : 0;
  s.stats[seat].sixes += values.filter((v) => v === 6).length;
  events.push({ type: 'rolled', seat, values, chain });
  // lần thứ 3 liên tiếp ra mặt thêm lượt: vẫn được đi nước này; chỉ khi không đá được quân thì mới mất lượt (xem `endRoll`)
  const delta = s.turn.pendingDelta;
  s.turn = { ...s.turn, natural: values, chain, reverse: false, adjusted: false, bonus: false, pendingDelta: undefined };
  if (delta) applyPendingDelta(s, seat, values, delta, events); else setDice(s, seat, values);
  // không có nước đi nhưng còn kỹ năng cứu được thì để người chơi quyết định
  if (s.turn.moves.length === 0 && !skillOption(s) && !itemOptions(s).length) {
    events.push({ type: 'no_moves', seat, values });
    // ra mặt đặc biệt mà không đi được: được tung lại; ra liên tiếp tới MAX_SPECIAL_RETRIES lần mới mất lượt
    const retries = s.turn.retries + 1;
    if (chain >= 3) { events.push({ type: 'triple_extra', seat }); advanceTurn(s, events); return; }
    if (isSpecial(s.config, values) && retries < MAX_SPECIAL_RETRIES) {
      const { chain: c, skillUsed, pickups, captures, used, main, buys } = s.turn;
      s.turn = { ...freshTurn(seat), chain: c, skillUsed, pickups, captures, used, main, retries, buys };
      s.turnCount += 1;
      events.push({ type: 'extra_turn', seat });
      events.push({ type: 'turn', seat, phase: 'ROLL', round: s.round });
      return;
    }
    advanceTurn(s, events);
    return;
  }
  events.push({ type: 'turn', seat, phase: 'MOVE', round: s.round });
}

/** Đã xong lần tung: tung tiếp nếu được thêm lượt, không thì sang người sau. */
function endRoll(s: MatchState, events: GameEvent[], finished: boolean) {
  const { seat, chain, bonus, skillUsed, pickups, captures, used, buys, itemsUsed } = s.turn;
  // đá được quân đã đặt lại chuỗi về 0 trước bước này, nên chuỗi còn ≥ 3 nghĩa là lần tung thứ 3 mà không đá được ai
  if (chain >= 3) { events.push({ type: 'triple_extra', seat }); advanceTurn(s, events); return; }
  if ((chain > 0 || bonus) && !finished) {
    // lượt thêm vẫn là lượt này: chuỗi thêm lượt và việc đã dùng kỹ năng được giữ nguyên
    s.turn = { ...freshTurn(seat), chain, skillUsed, pickups, captures, used, main: false, buys, itemsUsed };
    s.turnCount += 1;
    events.push({ type: 'extra_turn', seat });
    events.push({ type: 'turn', seat, phase: 'ROLL', round: s.round });
  } else advanceTurn(s, events);
}

function allows(o: Pick<ItemOption, 'targets' | 'targets2'> | null | undefined, target: number | undefined, target2: number | undefined): boolean {
  return !!o && abilityChoices(o).some((c) => c.target === target && c.target2 === target2);
}

const markUsed = (s: MatchState, def: AbilityDef) => {
  const classes = [effectClass(def), ...(def.effects.some((e) => e.op === 'dual_roll') ? ['reroll'] : [])];
  for (const c of classes) if (c && !s.turn.used.includes(c)) s.turn.used = [...s.turn.used, c];
};

function applySkill(s: MatchState, target: number | undefined, target2: number | undefined, events: GameEvent[]) {
  const option = skillOption(s);
  if (!option) throw new IllegalActionError('ILLEGAL_ACTION', 'Chưa dùng được kỹ năng');
  if (!allows(option, target, target2) || !targetsAllowed(s, s.turn.seat, option.skill, target, target2)) throw new IllegalActionError('ILLEGAL_ACTION', 'Mục tiêu không hợp lệ');
  const seat = s.turn.seat;
  const skill = skillOf(s, seat)!;
  s.turn.skillUsed = true;
  markUsed(s, skill);
  s.cooldowns[seat] = skill.activation.cooldownTurns;
  s.energy[seat] -= skill.activation.energyCost;
  events.push({ type: 'energy', seat, amount: -skill.activation.energyCost, total: s.energy[seat], reason: 'skill' });
  events.push({ type: 'skill_used', seat, skillId: skill.id, target });
  applyEffects(s, skill, target, events, target2);
}

function applyItem(s: MatchState, slot: number, target: number | undefined, target2: number | undefined, events: GameEvent[]) {
  const option = itemOptions(s).find((o) => o.slot === slot);
  if (!option) throw new IllegalActionError('ILLEGAL_ACTION', 'Chưa dùng được vật phẩm');
  if (!allows(option, target, target2) || !targetsAllowed(s, s.turn.seat, option.item, target, target2)) throw new IllegalActionError('ILLEGAL_ACTION', 'Mục tiêu không hợp lệ');
  const seat = s.turn.seat;
  s.inventory[seat].splice(slot, 1);
  const cost = itemEnergyCost(option.item);
  if (cost > 0) {
    s.energy[seat] -= cost;
    events.push({ type: 'energy', seat, amount: -cost, total: s.energy[seat], reason: 'item_cost' });
  }
  markUsed(s, option.item);
  // mặt xúc xắc tự chọn hiện ra ở sự kiện `rolled`
  s.turn.itemsUsed = [...(s.turn.itemsUsed ?? []), option.item.id];
  const uses = ((s.itemUses ??= {})[seat] ??= {});
  uses[option.item.id] = (uses[option.item.id] ?? 0) + 1;
  events.push({ type: 'item_used', seat, itemId: option.item.id, target: option.item.target === 'face' || option.item.effects[0].op === 'energy_restore' ? undefined : target });
  applyEffects(s, option.item, target, events, target2);
}

function applyEffects(s: MatchState, def: AbilityDef, target: number | undefined, events: GameEvent[], target2?: number) {
  const seat = s.turn.seat;
  for (const effect of def.effects) {
    if (effect.op === 'shield') {
      applyStatus(s, target!, 'shield', effect.turns, effect.counter, events);
    } else if (effect.op === 'place_trap') {
      const tile = tileIndex(getMap(s.mapId), s.pieces[target!].seat, s.pieces[target!].prog - (target2 ?? 0));
      s.traps.push({ tile, owner: seat, back: effect.back, ...(effect.onPass ? { onPass: true } : {}), expires: s.round + (effect.lifetimeRounds ?? PERMANENT_ROUNDS) - 1 });
      events.push({ type: 'trap_placed', seat, tile });
    } else if (effect.op === 'move_by') {
      const piece = s.pieces[target!];
      if (isShielded(s, piece.id)) { breakShield(s, piece.id, events); continue; }
      const from = piece.prog;
      const to = pushTarget(s, piece, effect.steps)!;
      piece.prog = to;
      events.push({ type: 'pushed', seat: piece.seat, pieceId: piece.id, from, to, path: backPath(from, to) });
    } else if (effect.op === 'swap') {
      const own = s.pieces[target!], other = s.pieces[target2!];
      if (isShielded(s, other.id)) { breakShield(s, other.id, events); continue; }
      const [to, otherTo] = swapProgs(s, own, other, effect.range)!;
      events.push({ type: 'swapped', seat, pieceId: own.id, from: own.prog, to, otherId: other.id, otherFrom: other.prog, otherTo });
      own.prog = to;
      other.prog = otherTo;
    } else if (effect.op === 'sleep') {
      if (applyStatus(s, target!, 'sleep', effect.turns, undefined, events) && effect.repeatLock) s.lastFrozen[seat] = target!;
    } else if (effect.op === 'status') {
      if (effect.breakShield && isShielded(s, target!)) {
        // khiên chặn hiệu ứng và mất (một lớp)
        events.push({ type: 'status_blocked', pieceId: target!, status: effect.status, reason: 'immune' });
        breakShield(s, target!, events);
      } else applyStatus(s, target!, effect.status, effect.turns, effect.amount, events);
    } else if (effect.op === 'stride') {
      const stride = { pieceId: target!, extra: target2!, capture: effect.capture };
      s.turn.stride = stride;
      // chỉ còn các nước đi của quân đã chọn mà đoạn đi thêm hợp lệ
      s.turn.moves = s.turn.moves.filter((m) => {
        const to = m.pieceId === stride.pieceId ? targetProg(s, s.pieces[m.pieceId], m.die) : null;
        return to !== null && strideValid(s, s.pieces[m.pieceId], to, stride.extra, stride.capture);
      });
      s.turn.legal = piecesOf(s.turn.moves);
    } else if (effect.op === 'dual_roll') {
      s.turn.priorChain = s.turn.chain;
      s.turn.fate = [rollDice(s), rollDice(s)];
      events.push({ type: 'fate_rolled', seat, options: s.turn.fate.map((f) => [...f]) });
    } else if (effect.op === 'chain_lightning') {
      const { targets, blockedBy } = lightningChain(s, seat, target2!, effect.chainRange, effect.knockback.length);
      events.push({ type: 'lightning_chain', seat, source: target!, targets: [...targets], ...(blockedBy !== undefined ? { blockedBy } : {}) });
      targets.forEach((id, i) => {
        const piece = s.pieces[id];
        const to = forcedBack(s, piece, effect.knockback[i]);
        if (to === null) return;
        const from = piece.prog;
        piece.prog = to;
        events.push({ type: 'pushed', seat: piece.seat, pieceId: id, from, to, path: backPath(from, to) });
      });
      if (blockedBy !== undefined) breakShield(s, blockedBy, events);
      // tiêu hao năng lượng của chủ các quân trúng sét, mỗi người một lần
      if (effect.drainPercent) for (const owner of new Set(targets.map((id) => s.pieces[id].seat))) if (owner !== seat) drainEnergy(s, owner, effect.drainPercent, targets.find((id) => s.pieces[id].seat === owner)!, events);
      // Câm lặng chủ của mọi quân trúng sét (mỗi người một lần); trúng khiên hoặc miễn khống chế thì không dính
      if (effect.silenceTurns) {
        const silenced = new Set<number>();
        for (const id of targets) {
          const owner = s.pieces[id].seat;
          if (owner === seat || silenced.has(owner)) continue;
          silenced.add(owner);
          applyStatus(s, id, 'silence', effect.silenceTurns, undefined, events);
        }
      }
    } else if (effect.op === 'root_zone') {
      const tiles = zoneTiles(s, s.pieces[target!], target2! - effect.range, effect.size);
      s.zones.push({ tiles, owner: seat, cost: effect.cost, turns: effect.turns, drainPercent: effect.drainPercent });
      events.push({ type: 'zone_placed', seat, tiles, turns: effect.turns });
    } else if (effect.op === 'quake') {
      const own = s.pieces[target!];
      // quân đi sau bị đẩy trước để không chặn chỗ lùi của quân đi trước
      for (const piece of quakeVictims(s, own, effect.range).sort((a, b) => a.prog - b.prog || a.id - b.id)) pushBack(s, piece, effect.knockback, events);
      if (!isShielded(s, own.id)) applyStatus(s, own.id, 'shield', effect.shieldTurns, undefined, events);
    } else if (effect.op === 'frost_field') {
      const victims = frostVictims(s, s.pieces[target!], effect.bands);
      const nearest = effect.freezeNearest ? frostNearest(s, victims) : null;
      for (const v of victims) {
        // quân gần nhất đứng im (như Đóng Băng); không đóng băng được thì chịu làm chậm như các quân khác
        const frozen = v.id === nearest && !isShielded(s, v.id) && applyStatus(s, v.id, 'sleep', effect.freezeNearest!, undefined, events);
        if (!frozen) applyStatus(s, v.id, 'frost_mark', effect.turns, v.percent, events);
        // hút năng lượng từ quân thật sự bị làm chậm hoặc đóng băng (khiên chặn thì không), càng xa càng ít
        if (v.drainPercent && (frozen || hasStatus(s, v.id, 'frost_mark'))) drainEnergy(s, s.pieces[v.id].seat, v.drainPercent, v.id, events, seat);
      }
    } else if (effect.op === 'tide') {
      const piece = s.pieces[target!];
      if (allied(s, piece.seat, seat)) applyStatus(s, piece.id, 'water_phantom', effect.turns, effect.reach, events);
      else pushBack(s, piece, effect.knockback, events);
    } else if (effect.op === 'tune_die') {
      // số mới thay số tung (ra quân, về đích theo số mới); thêm lượt đã chốt lúc tung nên không đổi
      const from = s.turn.dice as number[];
      const to = from.map((d, i) => (i === (target2 ?? 0) ? d + target! : d));
      s.turn.natural = to;
      setDice(s, seat, to);
      events.push({ type: 'die_changed', seat, from, to });
    } else if (effect.op === 'dragon_dash') {
      dragonDash(s, seat, target!, target2!, events);
    } else if (effect.op === 'energy_restore') {
      gainEnergy(s, s.config.teams && target !== undefined ? (target as Seat) : seat, effect.amount, 'item', events);
    } else if (effect.op === 'cooldown_reduce') {
      s.cooldowns[seat] = Math.max(0, (s.cooldowns[seat] ?? 0) - effect.amount);
    } else if (effect.op === 'extra_turn') {
      s.turn.bonus = true; // lượt tung thêm sau lượt này
    } else if (effect.op === 'status_area') {
      const map = getMap(s.mapId), L = map.loopLength;
      const centre = tileIndex(map, s.pieces[target!].seat, s.pieces[target!].prog);
      const near = (p: Piece) => {
        if (p.prog < 0 || p.prog >= L) return false;
        const d = Math.abs(tileIndex(map, p.seat, p.prog) - centre);
        return Math.min(d, L - d) <= effect.radius;
      };
      for (const p of s.pieces) {
        if (p.id !== target && (allied(s, p.seat, seat) || s.left.includes(p.seat) || !near(p) || hasStatus(s, p.id, effect.status))) continue;
        applyStatus(s, p.id, effect.status, effect.turns, effect.amount, events);
      }
    } else if (effect.op === 'cleanse' || effect.op === 'dispel') {
      removeStatuses(s, target!, effect.op, events);
    } else if (effect.op === 'choose_die') {
      s.turn.priorChain = s.turn.chain;
      resolveRoll(s, seat, s.config.dice === 2 ? [target!, target2!] : [target!], events);
    } else if (effect.op === 'reverse') {
      s.turn.reverse = true;
      // `max`: lùi tối đa bấy nhiêu ô dù tung ra số lớn hơn
      setDice(s, seat, (s.turn.dice as number[]).map((d) => (effect.max ? Math.min(d, effect.max) : d)));
    } else if (effect.op === 'modify_die') {
      const from = s.turn.dice as number[];
      const to = from.map((d) => d + effect.amount);
      setDice(s, seat, to);
      events.push({ type: 'die_changed', seat, from, to });
    } else if (effect.op === 'reroll_die' && effect.keepBest) {
      const old = [...(s.turn.natural ?? [])];
      const fresh = rollDice(s);
      const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
      resolveRoll(s, seat, sum(fresh) > sum(old) ? fresh : old, events);
    } else if (effect.op === 'energy_steal') {
      for (const v of effect.all ? rivalSeats(s, seat) : [s.pieces[target!].seat]) {
        const take = drainAmount(s.energy[v] ?? 0, effect.percent);
        if (take <= 0) continue;
        s.energy[v] -= take;
        events.push({ type: 'energy', seat: v, amount: -take, total: s.energy[v], reason: 'stolen' });
        gainEnergy(s, seat, take, 'steal', events);
      }
    } else if (effect.op === 'item_steal') {
      const victim = s.pieces[target!].seat;
      const bag = s.inventory[victim];
      if (!bag.length) continue;
      let idx = 0;
      if (effect.pick === 'best') bag.forEach((id, i) => { if (rarityRank(ITEMS[id].rarity) > rarityRank(ITEMS[bag[idx]].rarity)) idx = i; });
      else idx = lootInt(s, bag.length);
      const [id] = bag.splice(idx, 1);
      s.inventory[seat].push(id);
      events.push({ type: 'item_changed', seat, kind: 'steal', itemId: id, victim });
    } else if (effect.op === 'item_lock') {
      if (effect.all) for (const v of rivalSeats(s, seat)) applyStatus(s, v * 4, 'item_lock', effect.turns, undefined, events);
      else applyStatus(s, target!, 'item_lock', effect.turns, undefined, events);
    } else if (effect.op === 'item_upgrade') {
      const bag = s.inventory[seat];
      const order = bag.map((id, i) => i).filter((i) => ITEMS[bag[i]] && rarityRank(ITEMS[bag[i]].rarity) < 5)
        .sort((a, b) => rarityRank(ITEMS[bag[a]].rarity) - rarityRank(ITEMS[bag[b]].rarity) || a - b);
      for (const i of effect.all ? order : order.slice(0, 1)) {
        const from = bag[i];
        const rarity = RARITIES[Math.min(4, rarityRank(ITEMS[from].rarity) - 1 + effect.tiers)];
        const pool = Object.values(ITEMS).filter((it) => it.rarity === rarity && it.id !== from);
        if (!pool.length) continue;
        bag[i] = pool[lootInt(s, pool.length)].id;
        events.push({ type: 'item_changed', seat, kind: 'upgrade', itemId: bag[i], fromItemId: from });
      }
    } else if (effect.op === 'item_duplicate') {
      const bag = s.inventory[seat];
      const limit = rarityRank(effect.maxRarity);
      // không nhân bản chính món nhân bản (tránh vòng lặp vô hạn), mỗi loại một lần, tôn trọng giới hạn trùng
      const count = (id: string) => bag.filter((x) => x === id).length;
      const order = [...new Set(bag)].filter((id) => ITEMS[id] && rarityRank(ITEMS[id].rarity) <= limit && !ITEMS[id].effects.some((e) => e.op === 'item_duplicate') && count(id) < ITEM_CONFIG.inventory.maxDuplicateItems)
        .sort((a, b) => rarityRank(ITEMS[b].rarity) - rarityRank(ITEMS[a].rarity));
      for (const id of effect.all ? order : order.slice(0, 1)) {
        if (bag.length >= ITEM_CONFIG.inventory.maxSlots) break;
        bag.push(id);
        events.push({ type: 'item_changed', seat, kind: 'duplicate', itemId: id });
      }
    } else if (effect.op === 'displacement_immunity') {
      const ids = effect.all ? s.pieces.filter((p) => p.seat === seat && onTrack(s, p)).map((p) => p.id) : [target!];
      for (const id of ids) applyStatus(s, id, 'anchor', effect.turns, undefined, events);
    } else if (effect.op === 'place_barrier') {
      const map = getMap(s.mapId), piece = s.pieces[target!];
      const tiles: number[] = [];
      for (let k = 0; k < effect.width && piece.prog - k >= 0; k++) {
        const tile = tileIndex(map, piece.seat, piece.prog - k);
        if (map.tiles[tile].type === 'spawn' || map.tiles[tile].type === 'safe' || s.barriers.some((b) => b.tile === tile)) continue;
        s.barriers.push({ tile, owner: seat, expires: s.round + effect.lifetimeRounds - 1 });
        tiles.push(tile);
      }
      events.push({ type: 'barrier_placed', seat, tiles });
    } else if (effect.op === 'rewind_position') {
      const ids = effect.all ? s.pieces.filter((p) => p.seat === seat).map((p) => p.id) : [target!];
      for (const id of ids) {
        const piece = s.pieces[id];
        const to = rewindTarget(s, piece, effect.turnsBack);
        if (to === null) continue;
        const from = piece.prog;
        piece.prog = to;
        events.push({ type: 'moved', seat, pieceId: id, from, to, path: backPath(from, to), kind: 'rewind' });
      }
    } else if (effect.op === 'cooldown_increase') {
      for (const v of effect.all ? rivalSeats(s, seat) : [s.pieces[target!].seat]) if (skillOf(s, v)) s.cooldowns[v] = Math.min(9, (s.cooldowns[v] ?? 0) + effect.amount);
    } else if (effect.op === 'stasis') {
      const map = getMap(s.mapId), centre = ringTile(s, s.pieces[target!]);
      const ids = s.pieces.filter((p) => p.id === target || (effect.radius > 0 && p.seat === seat && onTrack(s, p) && ringDistance(s, ringTile(s, p), centre) <= effect.radius)).map((p) => p.id);
      void map;
      for (const id of ids) applyStatus(s, id, 'stasis', effect.turns, undefined, events);
    } else if (effect.op === 'mark_target') {
      const victim = s.pieces[target!].seat;
      const ids = effect.all ? s.pieces.filter((p) => p.seat === victim && onTrack(s, p)).map((p) => p.id) : [target!];
      for (const id of ids) applyStatus(s, id, 'marked', effect.turns, effect.bounty, events);
    } else if (effect.op === 'on_capture_reward') {
      const ids = effect.all ? s.pieces.filter((p) => p.seat === seat && onTrack(s, p)).map((p) => p.id) : [target!];
      for (const id of ids) applyStatus(s, id, 'bounty', effect.turns, effect.energy, events);
    } else if (effect.op === 'force_deploy') {
      for (let i = 0; i < effect.count; i++) {
        const piece = s.pieces.find((p) => p.seat === seat && p.prog === -1);
        if (!piece) break;
        piece.prog = 0;
        s.moveCount += 1;
        events.push({ type: 'moved', seat, pieceId: piece.id, from: -1, to: 0, spawn: true, path: [0] });
        gainEnergy(s, seat, ENERGY.gain.spawn, 'spawn', events);
        if (!resolveVictims(s, seat, piece, -1, 0, events)) landOn(s, piece, {}, events);
        if (effect.shieldTurns && piece.prog >= 0) applyStatus(s, piece.id, 'shield', effect.shieldTurns, undefined, events);
      }
    } else if (effect.op === 'split_move') {
      const d = (s.turn.dice as number[])[0];
      const a = Math.min(6, Math.ceil(d / 2) + effect.bonus), b = Math.min(6, Math.floor(d / 2) + effect.bonus);
      s.turn.adjusted = true; // ra quân và lên chuồng vẫn theo mặt gốc
      setDice(s, seat, [a, b]);
      events.push({ type: 'die_changed', seat, from: [d], to: [a, b] });
    } else if (effect.op === 'reveal_inventory') {
      for (const v of effect.all ? rivalSeats(s, seat) : [s.pieces[target!].seat]) events.push({ type: 'inventory_revealed', seat, target: v, items: [...s.inventory[v]] });
    } else if (effect.op === 'reveal_traps') {
      const mine = s.pieces.filter((p) => p.seat === seat && onTrack(s, p)).map((p) => ringTile(s, p));
      const reach = effect.radius;
      const found = s.traps.filter((t) => !allied(s, t.owner, seat) && (reach === undefined || mine.some((m) => ringDistance(s, m, t.tile) <= reach)));
      events.push({ type: 'traps_revealed', seat, tiles: found.map((t) => t.tile) });
      if (effect.disarm) {
        s.traps = s.traps.filter((t) => !found.includes(t));
        for (const t of found) events.push({ type: 'trap_expired', seat: t.owner, tile: t.tile });
      }
    } else if (effect.op === 'ignore_obstacles') {
      s.turn.ghost = effect.all ? 'all' : [...(Array.isArray(s.turn.ghost) ? s.turn.ghost : []), target!];
    } else if (effect.op === 'random_effect') {
      const pick = effect.choices[lootInt(s, effect.choices.length)];
      if (pick.op === 'energy_restore') gainEnergy(s, seat, pick.amount ?? 20, 'item', events);
      else if (pick.op === 'cooldown_reduce') s.cooldowns[seat] = Math.max(0, (s.cooldowns[seat] ?? 0) - (pick.amount ?? 1));
      else if (pick.op === 'extra_turn') s.turn.bonus = true;
      else if (pick.op === 'modify_die' && s.turn.phase === 'MOVE' && s.turn.dice) {
        const from = s.turn.dice as number[];
        const to = from.map((d) => d + (pick.amount ?? 1));
        setDice(s, seat, to);
        events.push({ type: 'die_changed', seat, from, to });
      }
    } else if (effect.op === 'adjust_die' && s.turn.phase === 'ROLL') {
      s.turn.pendingDelta = target!; // chọn trước khi tung, không đổi được sau khi biết kết quả
    } else if (effect.op === 'adjust_die') {
      // target = +1/-1, target2 = viên nào (2 xúc xắc); `natural` giữ nguyên nên quyền ra quân và thưởng không đổi
      const from = s.turn.dice as number[];
      const to = from.map((d, i) => (i === (target2 ?? 0) ? Math.min(6, Math.max(1, d + target!)) : d));
      s.turn.adjusted = true;
      setDice(s, seat, to);
      events.push({ type: 'die_changed', seat, from, to });
    } else {
      resolveRoll(s, seat, rollTurnDice(s), events);
    }
  }
}

const backPath = (from: number, to: number) => Array.from({ length: from - to }, (_, i) => from - 1 - i);

/** Đẩy một quân lùi tối đa `steps` ô (rút ngắn nếu bị chiếm). */
function pushBack(s: MatchState, piece: Piece, steps: number, events: GameEvent[]) {
  if (isShielded(s, piece.id)) { breakShield(s, piece.id, events); return; }
  const to = forcedBack(s, piece, steps);
  if (to === null) return;
  const from = piece.prog;
  piece.prog = to;
  events.push({ type: 'pushed', seat: piece.seat, pieceId: piece.id, from, to, path: backPath(from, to) });
}

/** Gỡ khiên của quân (một lớp đã dùng). */
function breakShield(s: MatchState, pieceId: number, events: GameEvent[]) {
  s.effects = s.effects.filter((e) => !(e.kind === 'shield' && e.pieceId === pieceId));
  events.push({ type: 'shield_ended', pieceId });
}

/** Quân vừa đi từ `from` tới bậc chuồng hiện tại. */
function enterHome(s: MatchState, seat: Seat, piece: Piece, from: number, events: GameEvent[]) {
  const L = getMap(s.mapId).loopLength;
  const to = piece.prog;
  if (s.config.teams && from < L) {
    s.homeCount = (s.homeCount ?? 0) + 1;
    s.stats[seat].score = (s.stats[seat].score ?? 0) + homePoints(s.homeCount);
  }
  dropPieceStatuses(s, piece.id);
  events.push({ type: 'entered_home', seat, pieceId: piece.id, step: to - (L - 1) });
  // lên tới bậc chuồng cao nhất còn trống (các bậc cao hơn đã có quân nhà) thì được thêm lượt
  // (thắng trận được xét trước: người thắng không cần thêm lượt)
  if (to > from && to - (L - 1) === highestFreeStep(s, piece) && !hasWon(s, piece.seat)) {
    s.turn.bonus = true;
    events.push({ type: 'home_bonus', seat, pieceId: piece.id, step: to - (L - 1) });
  }
  gainEnergy(s, seat, ENERGY.gain.goal, 'goal', events);
}

/** Quân vừa dừng trên đường vòng: nhặt hộp, rồi tới bẫy (thứ tự cố định). */
function landOn(s: MatchState, piece: Piece, resume: { die?: number }, events: GameEvent[]) {
  const map = getMap(s.mapId);
  const tile = tileIndex(map, piece.seat, piece.prog);
  // người đang điều khiển quân (kể cả quân đồng đội) là người nhặt
  claimTile(s, piece.seat === s.turn.seat ? s.turn.seat : piece.seat, tile, resume, events);
  const trap = s.traps.findIndex((t) => t.tile === tile && !allied(s, t.owner, piece.seat));
  if (trap >= 0) springTrap(s, piece, trap, isPaired(s, piece), events);
}

/** Ô đầu tiên trong đoạn đi có bẫy "đi qua cũng dính" của đối thủ (`prog` và vị trí bẫy trong danh sách). */
function passingTrap(s: MatchState, piece: Piece, path: number[]) {
  const map = getMap(s.mapId);
  for (const prog of path) {
    if (prog < 0 || prog >= map.loopLength) continue;
    const tile = tileIndex(map, piece.seat, prog);
    const trap = s.traps.findIndex((t) => t.onPass && t.tile === tile && !allied(s, t.owner, piece.seat));
    if (trap >= 0) return { prog, trap };
  }
  return null;
}

/** Bẫy nổ lên quân đang đứng tại đó; `immune`: quân đứng cặp không bị đẩy. */
function springTrap(s: MatchState, piece: Piece, trap: number, immune: boolean, events: GameEvent[]) {
  const map = getMap(s.mapId);
  const { owner, back } = s.traps.splice(trap, 1)[0];
  const from = piece.prog;
  let to = from;
  if (isShielded(s, piece.id)) {
    // khiên đỡ bẫy rồi mất
    breakShield(s, piece.id, events);
  } else if (!immune) {
    const occupied = (prog: number) => s.pieces.some((p) => p.id !== piece.id && p.prog >= 0 && p.prog < map.loopLength && tileIndex(map, p.seat, p.prog) === tileIndex(map, piece.seat, prog));
    let t = Math.max(0, from - back);
    while (t > 0 && occupied(t)) t--;
    if (!occupied(t)) to = t;
  }
  piece.prog = to;
  events.push({ type: 'trap_triggered', seat: piece.seat, owner, pieceId: piece.id, from, to, path: backPath(from, to) });
}

/**
 * Xử lý quân đối thủ ở ô `to` sau khi `attacker` (đi từ `from`) dừng tại đó. Trả về true nếu quân tấn công bị phản chấn
 * (khi đó không nhặt vật phẩm, không dính bẫy). Thứ tự: khiên phản chấn, Thủy Ảnh, đá quân thường.
 */
function resolveVictims(s: MatchState, seat: Seat, attacker: Piece, from: number, to: number, events: GameEvent[], only?: ReadonlySet<number>): boolean {
  for (const victim of victimsAt(s, seat, to)) {
    if (only && !only.has(victim.id)) continue;
    const counter = isShielded(s, victim.id) ? counterOf(s, victim.id) : 0;
    if (counter) {
      // phản chấn: khiên vỡ, quân tấn công bật lùi tối đa `counter` ô (không quá ô xuất phát)
      breakShield(s, victim.id, events);
      let dest = from;
      for (let k = counter; k >= 1; k--) {
        const c = to - k;
        if (c <= from) { dest = from; break; }
        if (!piecesOnTile(s, tileIndex(getMap(s.mapId), attacker.seat, c), attacker.id).length) { dest = c; break; }
      }
      attacker.prog = dest;
      events.push({ type: 'counter_strike', seat: victim.seat, attackerId: attacker.id, shieldedId: victim.id, from: to, to: dest, path: backPath(to, dest) });
      return true;
    }
    // khiên thường: vỡ thay cho cú đá, hai quân đứng chung ô
    if (isShielded(s, victim.id)) { breakShield(s, victim.id, events); events.push({ type: 'kick_blocked', seat: victim.seat, attacker: seat, pieceId: victim.id }); continue; }
    if (hasStatus(s, victim.id, 'revive') && s.pieces.filter((p) => p.seat === victim.seat && p.id !== victim.id && p.prog === 0).length < 3) {
      // Lông Phượng: về ô xuất phát thay vì về chuồng
      const old = victim.prog;
      victim.prog = 0;
      s.effects = s.effects.filter((e) => !(e.kind === 'revive' && e.pieceId === victim.id));
      events.push({ type: 'status_ended', pieceId: victim.id, status: 'revive' });
      events.push({ type: 'phantom_relocated', seat: victim.seat, attacker: seat, pieceId: victim.id, from: old, to: 0, path: backPath(old, 0) });
      continue;
    }
    if (hasStatus(s, victim.id, 'water_phantom')) {
      // Thủy Ảnh: dịch chuyển lùi tới ô trống xa nhất trong phạm vi thay vì về chuồng
      const dest = phantomSpot(s, victim, statusAmount(s, victim.id, 'water_phantom'));
      if (dest !== null) {
        const old = victim.prog;
        victim.prog = dest;
        s.effects = s.effects.filter((e) => !(e.kind === 'water_phantom' && e.pieceId === victim.id));
        events.push({ type: 'status_ended', pieceId: victim.id, status: 'water_phantom' });
        events.push({ type: 'phantom_relocated', seat: victim.seat, attacker: seat, pieceId: victim.id, from: old, to: dest, path: dest < old ? backPath(old, dest) : Array.from({ length: dest - old }, (_, i) => old + 1 + i) });
        continue;
      }
    }
    events.push({ type: 'captured', seat, victimSeat: victim.seat, pieceId: victim.id, fromProg: victim.prog, streak: s.turn.captures + 1 });
    // thưởng: quân bị truy nã, và quân săn thưởng của người đá
    const marked = s.effects.find((e) => e.kind === 'marked' && e.pieceId === victim.id);
    if (marked) gainEnergy(s, seat, marked.amount ?? 20, 'bounty', events);
    const reward = s.effects.find((e) => e.kind === 'bounty' && e.pieceId === attacker.id);
    if (reward) {
      gainEnergy(s, seat, reward.amount ?? 25, 'bounty', events);
      s.effects = s.effects.filter((e) => e !== reward);
      events.push({ type: 'status_ended', pieceId: attacker.id, status: 'bounty' });
    }
    // đá quân của người đang dẫn đầu (tiến độ cao nhất, không hòa) thì được thưởng thêm
    if (isLeader(s, victim.seat) && !allied(s, victim.seat, seat)) gainEnergy(s, seat, ENERGY.gain.leaderCapture, 'leader', events);
    victim.prog = -1;
    dropPieceStatuses(s, victim.id);
    s.stats[seat].captures += 1;
    if (s.config.teams) s.stats[seat].score = (s.stats[seat].score ?? 0) + TEAM_POINTS.capture;
    gainEnergy(s, seat, ENERGY.gain.capture[Math.min(s.turn.captures, ENERGY.gain.capture.length - 1)], 'capture', events);
    levelCheck(s, seat, events);
    s.turn.captures += 1;
    s.stats[victim.seat].captured += 1;
    gainEnergy(s, victim.seat, ENERGY.gain.captured, 'captured', events); // bù cho người bị đá
    noteCaptured(s, victim.seat);
    if (s.config.extraOnCapture) s.turn.bonus = true;
    // đá được quân: chuỗi tung ra 1 hoặc 6 liên tiếp bắt đầu lại từ 0, xử lý trước giới hạn 3 lần
    s.turn.chain = 0;
    s.turn.priorChain = 0;
  }
  return false;
}

/**
 * Hỏa Long: quân mình lao tới ô quân được chọn và đá mọi quân đối thủ đá được trên đường (cả 1 và 2 xúc xắc).
 * Đá được quân thì đi tiếp phần điểm còn lại (tầm lao trừ khoảng cách) như một nước đi thường, và được tung thêm theo `extraOnCapture`.
 */
function dragonDash(s: MatchState, seat: Seat, ownId: number, enemyId: number, events: GameEvent[]) {
  const map = getMap(s.mapId);
  const piece = s.pieces[ownId];
  const enemy = s.pieces[enemyId];
  const tile = tileIndex(map, enemy.seat, enemy.prog);
  const to = (tile - map.players[piece.seat].spawnIndex + map.loopLength) % map.loopLength;
  const from = piece.prog;
  const natural = s.turn.natural ?? [];
  const range = s.config.dice === 2 ? Math.max(0, ...natural) : natural.reduce((a, b) => a + b, 0);
  const spare = Math.max(0, range - (to - from));
  const mark = events.length;
  const countered = dashLeg(s, seat, piece, to, events);
  if (countered) return void (!s.draft && afterMove(s, seat, undefined, events));
  const hit = events.slice(mark).some((e) => (e.type === 'captured' && e.seat === seat) || (e.type === 'phantom_relocated' && e.attacker === seat));
  if (hit && spare > 0 && piece.prog === to && dashOn(s, seat, piece, spare, events)) {
    // đã đi tiếp và tự xử lý điểm dừng
  } else landOn(s, piece, {}, events);
  if (!s.draft) afterMove(s, seat, undefined, events);
}

/** Một đoạn lao tới `to`: quét và đá mọi quân đá được trên đường. Trả về true nếu bị khiên phản chấn bật lại. */
function dashLeg(s: MatchState, seat: Seat, piece: Piece, to: number, events: GameEvent[], hitEnd = true): boolean {
  const map = getMap(s.mapId);
  const L = map.loopLength;
  const from = piece.prog;
  const path = Array.from({ length: to - from }, (_, i) => from + 1 + i);
  const mid = path.slice(0, -1).filter((prog) => prog < L);
  // chốt danh sách trước khi đá: quân Thủy Ảnh lùi lại không bị đá lần thứ hai
  const passed = mid.map((prog) => ({ prog, ids: new Set(dashVictimsOnTile(s, piece, tileIndex(map, piece.seat, prog)).map((p) => p.id)) })).filter((x) => x.ids.size);
  const swept = mid.flatMap((prog) => victimsOnTile(s, seat, tileIndex(map, piece.seat, prog)).filter((v) => isShielded(s, v.id) && !onSafeTile(s, v)));
  s.stats[seat].distance += to - from;
  s.moveCount += 1;
  events.push({ type: 'moved', seat, pieceId: piece.id, from, to, path, kind: 'dash' });
  for (const v of swept) { breakShield(s, v.id, events); events.push({ type: 'kick_blocked', seat: v.seat, attacker: seat, pieceId: v.id }); }
  for (const { prog, ids } of passed) {
    piece.prog = prog;
    resolveVictims(s, seat, piece, from, prog, events, ids);
  }
  piece.prog = to;
  return hitEnd && to < L ? resolveVictims(s, seat, piece, from, to, events) : false;
}

/**
 * Phần điểm còn lại sau khi Hỏa Long đá được quân: đi tiếp tối đa `spare` ô như nước đi thường
 * (luật chặn, chướng ngại, số bậc chuồng, bẫy đều áp dụng); không đi hết thì đi được bao nhiêu hay bấy nhiêu.
 * Trả về true nếu đã đi và xử lý xong điểm dừng.
 */
function dashOn(s: MatchState, seat: Seat, piece: Piece, spare: number, events: GameEvent[]): boolean {
  const L = getMap(s.mapId).loopLength;
  const here = piece.prog;
  let end: number | null = null;
  for (let k = spare; k >= 1 && end === null; k--) end = targetFor(s, piece, { dice: [k], natural: [k] }, 0);
  if (end === null || end <= here) return false;
  const path = Array.from({ length: end - here }, (_, i) => here + 1 + i);
  const trap = passingTrap(s, piece, path.slice(0, -1));
  let caught: number | null = null;
  if (trap) {
    if (isShielded(s, piece.id)) { s.traps.splice(trap.trap, 1); breakShield(s, piece.id, events); }
    else { caught = trap.trap; end = trap.prog; }
  }
  const countered = dashLeg(s, seat, piece, end, events, caught === null);
  if (countered) return true;
  if (caught !== null) springTrap(s, piece, caught, false, events);
  else if (end >= L) enterHome(s, seat, piece, here, events);
  else landOn(s, piece, {}, events);
  return true;
}

/** Bậc chuồng cao nhất chưa có quân nhà của chủ quân `piece` (không tính chính quân đó). */
export function highestFreeStep(s: MatchState, piece: Piece): number {
  const L = getMap(s.mapId).loopLength;
  const steps = getMap(s.mapId).players[piece.seat].home.length;
  const taken = new Set(s.pieces.filter((p) => p.seat === piece.seat && p.id !== piece.id && p.prog >= L).map((p) => p.prog - (L - 1)));
  for (let k = steps; k >= 1; k--) if (!taken.has(k)) return k;
  return 0;
}

/**
 * Mở cổng chuồng cho ghế có quân đang đứng đúng ô ngay trước cổng. Gọi sau khi mọi hệ quả của nước đi
 * (bẫy, phản chấn, dịch chuyển) đã xử lý xong nên chỉ xét vị trí cuối; đi ngang qua không tính. Mỗi ghế mở một lần.
 */
function openGates(s: MatchState, events: GameEvent[]): boolean {
  if (!s.config.homeGate) return false;
  const map = getMap(s.mapId), gate = gateProg(map.loopLength);
  let opened = false;
  for (const p of s.pieces) {
    if (p.prog !== gate || s.gates?.[p.seat]) continue;
    s.gates = { ...s.gates, [p.seat]: { pieceId: p.id, turn: s.turnCount } };
    events.push({ type: 'home_gate_opened', seat: p.seat, pieceId: p.id, tile: tileIndex(map, p.seat, gate), turn: s.turnCount });
    opened = true;
  }
  return opened;
}

/** Phần còn lại của một nước đi: kiểm tra thắng, hết trận, viên xúc xắc còn lại hoặc kết thúc lần tung. */
function afterMove(s: MatchState, seat: Seat, die: number | undefined, events: GameEvent[]) {
  openGates(s, events); // trước khi tính nước cho viên xúc xắc còn lại
  let finished = false;
  if (hasWon(s, seat) && !(s.config.teams ? s.finishedSeats?.includes(seat) : s.ranking.includes(seat))) {
    if (s.config.teams) {
      // 2v2: hoàn thành 4/4 chưa phải thắng; bỏ qua lượt người này, không chuyển quân/lượt/năng lượng cho đồng đội
      s.finishedSeats = [...(s.finishedSeats ?? []), seat];
      events.push({ type: 'player_completed', seat, finishedPieces: 4, teamFinished: teamFinishedPieces(s, teamOf(seat)) });
    } else {
      s.ranking.push(seat);
      events.push({ type: 'finished', seat, rank: s.ranking.length });
    }
    finished = true;
  }
  if (!checkEnd(s, events)) {
    // còn một viên chưa dùng (chế độ 2 xúc xắc)
    const rest = die === undefined || finished ? [] : (s.turn.dice as number[]).filter((_, i) => i !== die);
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
    if (s.draft?.seat === action.seat) {
      const t = s.itemTiles.find((x) => x.tile === s.draft!.tile);
      if (t) { t.status = 'RESPAWNING'; t.readyRound = s.round + ITEM_CONFIG.spawn.respawnRounds; }
      s.draft = null;
    }
    for (const p of s.pieces) if (p.seat === action.seat) p.prog = -1;
    s.effects = s.effects.filter((e) => s.pieces[e.pieceId].seat !== action.seat);
    s.inventory[action.seat] = [];
    s.traps = s.traps.filter((t) => t.owner !== action.seat);
    if (!checkEnd(s, events) && s.turn.seat === action.seat) advanceTurn(s, events);
  } else if (s.draft && action.type !== 'draft_pick' && action.type !== 'draft_timeout') {
    throw new IllegalActionError('WRONG_PHASE', 'Đang chọn vật phẩm');
  } else if (action.type === 'draft_pick' || action.type === 'draft_timeout') {
    const d = s.draft;
    if (!d || d.id !== action.draftId) throw new IllegalActionError('ILLEGAL_ACTION', 'Lựa chọn vật phẩm không còn hiệu lực');
    let itemId: string | null, slot: number | undefined;
    if (action.type === 'draft_pick') {
      if (!draftPickAllowed(s, action.draftId, action.itemId, action.replaceSlot)) throw new IllegalActionError('ILLEGAL_ACTION', 'Lựa chọn vật phẩm không hợp lệ');
      itemId = action.itemId; slot = action.replaceSlot;
    } else {
      // hết giờ: lấy lựa chọn đầu tiên; túi đầy thì giữ nguyên túi
      itemId = s.inventory[d.seat].length >= ITEM_CONFIG.inventory.maxSlots ? null : d.autoPick;
    }
    const resume = resolveDraft(s, itemId, slot, action.type === 'draft_timeout', events);
    if (resume) afterMove(s, d.seat, resume.die, events);
  } else if (s.turn.fate && action.type !== 'pick_fate') {
    throw new IllegalActionError('WRONG_PHASE', 'Đang chọn kết quả Song Mệnh');
  } else if (action.type === 'pick_fate') {
    const fate = s.turn.fate;
    if (!fate || !fate[action.index]) throw new IllegalActionError('ILLEGAL_ACTION', 'Không có kết quả để chọn');
    const values = fate[action.index];
    s.turn.fate = undefined;
    events.push({ type: 'fate_picked', seat: s.turn.seat, index: action.index, values: [...values] });
    s.turn.priorChain = s.turn.chain;
    resolveRoll(s, s.turn.seat, values, events);
  } else if (action.type === 'roll') {
    if (s.turn.phase !== 'ROLL') throw new IllegalActionError('WRONG_PHASE');
    s.turn.priorChain = s.turn.chain;
    resolveRoll(s, s.turn.seat, rollTurnDice(s), events);
  } else if (action.type === 'use_skill') {
    applySkill(s, action.target, action.target2, events);
  } else if (action.type === 'use_item') {
    applyItem(s, action.slot, action.target, action.target2, events);
  } else if (action.type === 'buy_item') {
    buyItem(s, action.itemId, events);
  } else if (action.type === 'discard_item') {
    const seat = s.turn.seat;
    const id = s.inventory[seat]?.[action.slot];
    if (!id) throw new IllegalActionError('ILLEGAL_ACTION');
    s.inventory[seat] = s.inventory[seat].filter((_, i) => i !== action.slot);
    events.push({ type: 'item_changed', seat, kind: 'discard', itemId: id });
  } else if (action.type === 'pass') {
    if (s.turn.phase !== 'MOVE' || s.turn.moves.length > 0) throw new IllegalActionError('ILLEGAL_ACTION', 'Vẫn còn nước đi');
    events.push({ type: 'no_moves', seat: s.turn.seat, values: s.turn.natural as number[] });
    // đã nhận lượt thưởng (vd. Sen Thời Gian) thì vẫn được tung tiếp dù lần này không đi được
    if (s.turn.chain >= 3) { events.push({ type: 'triple_extra', seat: s.turn.seat }); advanceTurn(s, events); } else if (s.turn.bonus) endRoll(s, events, false); else advanceTurn(s, events);
  } else if (action.type === 'move') {
    if (s.turn.phase !== 'MOVE') throw new IllegalActionError('WRONG_PHASE');
    if (!hasMove(s, action.pieceId, action.die)) throw new IllegalActionError('ILLEGAL_ACTION', 'Quân không đi được');
    const seat = s.turn.seat;
    const map = getMap(s.mapId);
    const L = map.loopLength;
    const piece = s.pieces[action.pieceId];
    let to = targetProg(state, state.pieces[action.pieceId], action.die) as number;
    const from = piece.prog;
    const path: number[] = [];
    if (from === -1) path.push(0);
    else if (to < from) path.push(...backPath(from, to));
    else for (let q = from + 1; q <= to; q++) path.push(q);
    // đi ngang bẫy thì bị chặn ngay tại ô bẫy; khiên đỡ được thì đi tiếp (ô dừng cuối do `landOn` lo)
    const ahead = s.turn.stride;
    const goesOn = ahead?.pieceId === piece.id && strideValid(s, piece, to, ahead.extra, ahead.capture);
    const passed = from === -1 ? null : passingTrap(s, piece, goesOn ? path : path.slice(0, -1));
    let caught: number | null = null;
    if (passed) {
      if (isShielded(s, piece.id)) {
        s.traps.splice(passed.trap, 1);
        breakShield(s, piece.id, events);
      } else {
        caught = passed.trap;
        to = passed.prog;
        path.length = path.indexOf(to) + 1;
      }
    }
    piece.prog = to;
    s.stats[seat].distance += from === -1 ? 0 : Math.max(0, to - from);
    s.moveCount += 1;
    s.turn.reverse = false; // đi lùi chỉ tính cho một nước
    events.push({ type: 'moved', seat, pieceId: piece.id, from, to, spawn: from === -1 || undefined, path });
    if (from === -1) gainEnergy(s, seat, ENERGY.gain.spawn, 'spawn', events);
    // Mộc: quân đối thủ dừng trong vùng rễ (mắc kẹt) bị chủ vùng hút năng lượng
    const rootMap = getMap(s.mapId);
    if (to >= 0 && to < rootMap.loopLength) {
      const tile = tileIndex(rootMap, piece.seat, to);
      const zone = (s.zones ?? []).find((z) => !allied(s, z.owner, piece.seat) && z.tiles.includes(tile));
      if (zone?.drainPercent) drainEnergy(s, seat, zone.drainPercent, piece.id, events, zone.owner);
    }
    // Hàn Ấn làm chậm mọi nước đi của quân bị đánh dấu cho tới khi hết thời gian
    const stride = s.turn.stride;
    s.turn.stride = undefined;
    if (caught !== null) {
      // bị giữ giữa đường: không đá quân, không nhặt hộp, không đi thêm
      springTrap(s, piece, caught, false, events);
    } else if (to < L) {
      if (!resolveVictims(s, seat, piece, from, to, events)) landOn(s, piece, { die: action.die }, events);
      // Phong Hành: đi thêm sau nước thường; bị bẫy hay phản chấn đẩy đi thì thôi
      if (stride && stride.pieceId === piece.id && piece.prog === to && strideValid(s, { ...piece, prog: from }, to, stride.extra, stride.capture)) {
        let end = to + stride.extra;
        const extraPath = Array.from({ length: stride.extra }, (_, i) => to + 1 + i);
        const inStride = passingTrap(s, piece, extraPath.slice(0, -1));
        if (inStride && !isShielded(s, piece.id)) {
          end = inStride.prog;
          piece.prog = end;
          s.stats[seat].distance += end - to;
          events.push({ type: 'moved', seat, pieceId: piece.id, from: to, to: end, path: extraPath.slice(0, end - to), kind: 'stride' });
          springTrap(s, piece, inStride.trap, false, events);
        } else {
          if (inStride) { s.traps.splice(inStride.trap, 1); breakShield(s, piece.id, events); }
          const captured = events.some((e) => (e.type === 'captured' && e.seat === seat) || (e.type === 'phantom_relocated' && e.attacker === seat));
          const ids = new Set(end < L ? dashVictimsOnTile(s, piece, tileIndex(getMap(s.mapId), piece.seat, end)).map((v) => v.id) : []);
          piece.prog = end;
          s.stats[seat].distance += stride.extra;
          events.push({ type: 'moved', seat, pieceId: piece.id, from: to, to: end, path: Array.from({ length: stride.extra }, (_, i) => to + 1 + i), kind: 'stride' });
          let countered = false;
          if (stride.capture && !captured && ids.size) {
            const bonus = s.turn.bonus;
            countered = resolveVictims(s, seat, piece, to, end, events, ids);
            s.turn.bonus = bonus; // đá ở đoạn thêm không được tung thêm
          }
          // đoạn thêm cũng tính là dừng chân: nhặt hộp (và bẫy), hoặc về đích
          if (end >= L) enterHome(s, seat, piece, to, events);
          else if (!countered) landOn(s, piece, { die: action.die }, events);
        }
      }
    } else {
      enterHome(s, seat, piece, from, events);
    }
    // đang chờ chọn vật phẩm thì lượt dừng ở đây, chọn xong mới đi tiếp
    if (!s.draft) afterMove(s, seat, action.die, events);
  } else {
    throw new IllegalActionError('ILLEGAL_ACTION');
  }

  // cổng có thể mở ngoài nước đi thường (đổi chỗ, hoặc còn chờ chọn vật phẩm): khi đó tính lại nước đi
  if (s.status === 'playing' && openGates(s, events) && s.turn.phase === 'MOVE' && s.turn.dice && !s.draft && !s.turn.stride) setDice(s, s.turn.seat, s.turn.dice);

  const all = announce(s, state.turn.seat, events);
  s.version += 1;
  s.eventSeq += all.length;
  return { state: s, events: all };
}

/** Kiểm tra hành động của một ghế có đang được phép không (server dùng trước khi apply) */
export function validateAction(state: MatchState, seat: Seat, action: Action): void {
  if (state.status !== 'playing') throw new IllegalActionError('MATCH_FINISHED');
  if (action.type === 'forfeit' || action.type === 'timeup') throw new IllegalActionError('ILLEGAL_ACTION');
  if (state.turn.seat !== seat) throw new IllegalActionError('NOT_YOUR_TURN');
  if (state.draft && action.type !== 'draft_pick' && action.type !== 'draft_timeout') throw new IllegalActionError('WRONG_PHASE', 'Đang chọn vật phẩm');
  if (action.type === 'draft_pick' && !draftPickAllowed(state, action.draftId, action.itemId, action.replaceSlot)) throw new IllegalActionError('ILLEGAL_ACTION');
  if (action.type === 'draft_timeout' && state.draft?.id !== action.draftId) throw new IllegalActionError('ILLEGAL_ACTION');
  if (state.turn.fate && action.type !== 'pick_fate') throw new IllegalActionError('WRONG_PHASE', 'Đang chọn kết quả Song Mệnh');
  if (action.type === 'pick_fate' && !state.turn.fate?.[action.index]) throw new IllegalActionError('ILLEGAL_ACTION');
  if (action.type === 'roll' && state.turn.phase !== 'ROLL') throw new IllegalActionError('WRONG_PHASE');
  if (action.type === 'move') {
    if (state.turn.phase !== 'MOVE') throw new IllegalActionError('WRONG_PHASE');
    if (!hasMove(state, action.pieceId, action.die)) throw new IllegalActionError('ILLEGAL_ACTION');
  }
  if (action.type === 'use_skill' && !allows(skillOption(state), action.target, action.target2)) throw new IllegalActionError('ILLEGAL_ACTION');
  if (action.type === 'use_item' && !allows(itemOptions(state).find((o) => o.slot === action.slot), action.target, action.target2)) throw new IllegalActionError('ILLEGAL_ACTION');
  if (action.type === 'buy_item') {
    const check = canBuy(state, seat, action.itemId);
    if (!check.ok) throw new IllegalActionError('ILLEGAL_ACTION', check.reason);
  }
  if (action.type === 'discard_item' && !state.inventory?.[seat]?.[action.slot]) throw new IllegalActionError('ILLEGAL_ACTION');
  if (action.type === 'pass' && (state.turn.phase !== 'MOVE' || state.turn.moves.length > 0)) throw new IllegalActionError('ILLEGAL_ACTION');
}
