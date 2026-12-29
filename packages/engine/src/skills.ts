// Truy vấn kỹ năng: khiên, điều kiện dùng, mục tiêu hợp lệ. Không biết tên nhân vật hay kỹ năng cụ thể.
import { allied, partnerOf } from './teams';
import { BALANCE, CHARACTERS, ENERGY, ITEMS, SKILLS, type AbilityDef, type ItemDef, type SkillDef } from '@ccn/content';
import { getMap, tileIndex } from './map';
import { blockReason, hasRemovable, hasStatus, seatHasStatus } from './status';
import { rarityRank } from './items';
import type { MatchState, Piece, Seat } from './types';

const scaled = new Map<string, SkillDef>();
/** Kỹ năng sau khi áp các bậc nâng tới `level` (bậc nào cũng dồn lên bậc trước). Cấp 0 hoặc không có bảng bậc: giữ nguyên. */
export function skillAtLevel(def: SkillDef, level: number): SkillDef {
  const n = Math.min(level, def.levels?.length ?? 0);
  if (n <= 0) return def;
  const key = `${def.id}:${n}`;
  let out = scaled.get(key);
  if (!out) {
    const activation = { ...def.activation };
    const effects = def.effects.map((e) => ({ ...e }));
    for (const step of def.levels!.slice(0, n)) {
      if (step.cooldownTurns !== undefined) activation.cooldownTurns = step.cooldownTurns;
      if (step.energyCost !== undefined) activation.energyCost = step.energyCost;
      if (step.set) Object.assign(effects[0], step.set);
    }
    out = { ...def, activation, effects };
    scaled.set(key, out);
  }
  return out;
}

/** Kỹ năng nhân vật của ghế, đã tính cấp hiện tại. */
export const skillOf = (state: MatchState, seat: Seat): SkillDef | null => {
  const id = state.characters?.[seat];
  const over = state.skillOverrides?.[seat];
  return id ? skillAtLevel(SKILLS[over ?? CHARACTERS[id].skill], levelOf(state, seat)) : null;
};

export const isShielded = (state: Pick<MatchState, 'effects'>, pieceId: number): boolean =>
  state.effects?.some((e) => e.kind === 'shield' && e.pieceId === pieceId) ?? false;

export const isAsleep = (state: Pick<MatchState, 'effects'>, pieceId: number): boolean =>
  state.effects?.some((e) => e.kind === 'sleep' && e.pieceId === pieceId) ?? false;

/** Quân nằm trên ô an toàn (loại ô khai ở balance_config.json) thì miễn nhiễm kỹ năng tấn công. */
export const onSafeTile = (state: Pick<MatchState, 'mapId'>, piece: Piece): boolean => {
  const types = BALANCE.skills.safeTileTypes;
  if (!types.length) return false;
  const map = getMap(state.mapId);
  return piece.prog >= 0 && piece.prog < map.loopLength && types.includes(map.tiles[tileIndex(map, piece.seat, piece.prog)].type);
};

/** Nhóm hiệu ứng không được cộng dồn giữa kỹ năng và vật phẩm trong cùng một lượt chính. */
const EFFECT_CLASS: Record<string, string> = { modify_die: 'die_mod', adjust_die: 'die_mod', reroll_die: 'reroll', move_by: 'forced_move', shield: 'shield', quake: 'forced_move', tide: 'forced_move', tune_die: 'die_mod', split_move: 'die_mod', swap: 'swap', sleep: 'control', stride: 'die_mod', dual_roll: 'die_mod', chain_lightning: 'forced_move' };
export const effectClass = (def: AbilityDef): string | undefined => EFFECT_CLASS[def.effects[0].op];

/** Khoảng cách ngắn nhất (theo ô trên vòng) từ quân `enemy` tới một quân trên đường vòng của `seat`. */
function nearestOwn(state: MatchState, seat: Seat, enemy: Piece): number {
  const map = getMap(state.mapId), L = map.loopLength;
  const e = tileIndex(map, enemy.seat, enemy.prog);
  let best = Infinity;
  for (const p of state.pieces) {
    if (p.seat !== seat || p.prog < 0 || p.prog >= L) continue;
    const d = Math.abs(tileIndex(map, p.seat, p.prog) - e);
    best = Math.min(best, d, L - d);
  }
  return best;
}

/** Ô của hai quân sau khi đổi chỗ (tính theo đường đi của chủ từng quân), hoặc null nếu không đổi được. */
export function swapProgs(state: MatchState, own: Piece, enemy: Piece, range: number): [number, number] | null {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  const onTrack = (p: Piece) => p.prog >= 0 && p.prog < L;
  if (allied(state, own.seat, enemy.seat) || !onTrack(own) || !onTrack(enemy) || state.left.includes(enemy.seat)) return null;
  if (onSafeTile(state, enemy) || onSafeTile(state, own)) return null;
  const a = tileIndex(map, own.seat, own.prog), b = tileIndex(map, enemy.seat, enemy.prog);
  // chỉ đổi quân đứng một mình trên ô, để không phát sinh đá hay ghép cặp
  const alone = (piece: Piece, tile: number) => !state.pieces.some((p) => p.id !== piece.id && onTrack(p) && tileIndex(map, p.seat, p.prog) === tile);
  if (a === b || !alone(own, a) || !alone(enemy, b)) return null;
  const progAt = (seat: Seat, tile: number) => (tile - map.players[seat].spawnIndex + L) % L;
  const ahead = progAt(own.seat, b) - own.prog;
  if (ahead < 1 || ahead > range) return null;
  return [progAt(own.seat, b), progAt(enemy.seat, a)];
}

/** Có quân cùng màu đứng chung ô trên đường vòng (cặp: không bị đá, đẩy hay dính bẫy). */
export const isPaired = (state: MatchState, piece: Piece): boolean =>
  state.config.pairs && piece.prog >= 0 && piece.prog < getMap(state.mapId).loopLength &&
  state.pieces.some((p) => p.id !== piece.id && p.seat === piece.seat && p.prog === piece.prog);

/** Ô đích khi một quân trên đường vòng bị đẩy lùi, hoặc null nếu không đẩy được. */
export function pushTarget(state: MatchState, piece: Piece, steps: number): number | null {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  if (piece.prog <= 0 || piece.prog >= L || isPaired(state, piece) || onSafeTile(state, piece)) return null;
  const to = Math.max(0, piece.prog + steps);
  const idx = tileIndex(map, piece.seat, to);
  const taken = state.pieces.some((p) => p.id !== piece.id && p.prog >= 0 && p.prog < L && tileIndex(map, p.seat, p.prog) === idx);
  return taken ? null : to;
}


/* ---------- Hình học dùng chung cho kỹ năng V3 (đường đua chung là một vòng `loopLength` ô) ---------- */
const loopOf = (state: Pick<MatchState, 'mapId'>) => getMap(state.mapId).loopLength;
export const onTrack = (state: Pick<MatchState, 'mapId'>, p: Piece): boolean => p.prog >= 0 && p.prog < loopOf(state);
export const ringTile = (state: Pick<MatchState, 'mapId'>, p: Piece): number => tileIndex(getMap(state.mapId), p.seat, p.prog);
export const ringDistance = (state: Pick<MatchState, 'mapId'>, a: number, b: number): number => { const L = loopOf(state), d = Math.abs(a - b); return Math.min(d, L - d); };
/** Ô an toàn dùng chung: nhiều màu cùng đứng, không ai bị đá. Kỹ năng và vật phẩm khác vẫn nhắm được. */
export const noKickTile = (state: Pick<MatchState, 'mapId'>, tile: number): boolean => getMap(state.mapId).tiles[tile]?.type === 'safe';
/** Quân đang đứng trên ô vòng `tile`. */
export const piecesOnTile = (state: MatchState, tile: number, exceptId?: number): Piece[] =>
  state.pieces.filter((p) => p.id !== exceptId && onTrack(state, p) && ringTile(state, p) === tile);
/** Quân đối thủ bị đá nếu ghế `seat` dừng ở ô vòng `tile`: quân đứng lẻ (cặp thì an toàn). */
export function victimsOnTile(state: MatchState, seat: Seat, tile: number): Piece[] {
  if (noKickTile(state, tile)) return [];
  const enemies = piecesOnTile(state, tile).filter((p) => !allied(state, p.seat, seat));
  return enemies.filter((p) => enemies.filter((o) => o.seat === p.seat).length === 1);
}
/** Quân đối thủ mà kỹ năng tấn công có thể nhắm: trên đường đua, không ở ô an toàn, không phải cặp (khiên vẫn là mục tiêu hợp lệ). */
export const hittable = (state: MatchState, seat: Seat, p: Piece): boolean =>
  !allied(state, p.seat, seat) && !hasStatus(state, p.id, 'stealth') && !hasStatus(state, p.id, 'stasis') && !state.left.includes(p.seat) && state.seats[p.seat].active && onTrack(state, p) && p.prog >= 1 && !onSafeTile(state, p) && !isPaired(state, p);

/** Ô lùi `steps` (rút ngắn dần nếu bị chiếm); không về chuồng, không đè quân khác. */
export function forcedBack(state: MatchState, piece: Piece, steps: number): number | null {
  for (let k = steps; k >= 1; k--) {
    const to = piece.prog - k;
    if (to < 0) continue;
    if (!piecesOnTile(state, tileIndex(getMap(state.mapId), piece.seat, to), piece.id).length) return to;
  }
  return null;
}

/** Nơi Thủy Ảnh đưa quân tới: ô trống xa nhất trong `reach` ô phía trước, không có thì xa nhất phía sau. */
export function phantomSpot(state: MatchState, piece: Piece, reach: number): number | null {
  const map = getMap(state.mapId), L = map.loopLength;
  const free = (prog: number) => prog >= 0 && prog < L && !piecesOnTile(state, tileIndex(map, piece.seat, prog), piece.id).length;
  for (let k = reach; k >= 1; k--) if (free(piece.prog + k)) return piece.prog + k;
  for (let k = reach; k >= 1; k--) if (free(piece.prog - k)) return piece.prog - k;
  return null;
}

/** Đối thủ Nộ Hải nhắm được: đẩy lùi được và nằm trong `range` ô phía trước một quân của mình. */
export function tideTargets(state: MatchState, seat: Seat, range: number, knockback: number): Piece[] {
  const L = loopOf(state);
  return state.pieces.filter((p) => hittable(state, seat, p) && (isShielded(state, p.id) || forcedBack(state, p, knockback) !== null) &&
    state.pieces.some((own) => own.seat === seat && onTrack(state, own) && ((ringTile(state, p) - ringTile(state, own) + L) % L) >= 1 && ((ringTile(state, p) - ringTile(state, own) + L) % L) <= range));
}

/** Đối thủ bị động đất quanh quân `own` đẩy lùi. */
export const quakeVictims = (state: MatchState, own: Piece, range: number): Piece[] =>
  state.pieces.filter((p) => hittable(state, own.seat, p) && ringDistance(state, ringTile(state, own), ringTile(state, p)) <= range);

/** Đối thủ trong luồng băng trước quân `own`, kèm phần trăm chậm theo khoảng cách. */
export function frostVictims(state: MatchState, own: Piece, bands: { within: number; percent: number; drainPercent?: number }[]): { id: number; percent: number; drainPercent?: number; d: number }[] {
  const L = loopOf(state);
  return state.pieces.flatMap((p) => {
    if (!hittable(state, own.seat, p) || hasStatus(state, p.id, 'frost_mark') || (!isShielded(state, p.id) && blockReason(state, p.id, 'frost_mark'))) return [];
    const d = (ringTile(state, p) - ringTile(state, own) + L) % L;
    const band = d >= 1 ? bands.find((b) => d <= b.within) : undefined;
    return band ? [{ id: p.id, percent: band.percent, drainPercent: band.drainPercent, d }] : [];
  });
}

/** Quân gần nhất trong luồng băng: cách gần hơn trước, hòa thì tiến độ cao hơn, rồi mã quân nhỏ hơn. */
export function frostNearest(state: MatchState, victims: { id: number; d: number }[]): number | null {
  const best = [...victims].sort((a, b) => a.d - b.d || state.pieces[b.id].prog - state.pieces[a.id].prog || a.id - b.id)[0];
  return best ? best.id : null;
}

/** Quân đối thủ nhắm được làm mục tiêu đầu tiên của Lôi từ quân `source` của mình. */
export function chainFirstTargets(state: MatchState, seat: Seat, source: Piece, range: number): number[] {
  const src = ringTile(state, source);
  return state.pieces.filter((p) => hittable(state, seat, p) && ringDistance(state, src, ringTile(state, p)) <= range).map((p) => p.id);
}

/**
 * Chuỗi sét: mục tiêu kế là quân gần nhất (cách mục tiêu trước tối đa `chainRange`), hòa thì tiến độ cao hơn, rồi mã quân nhỏ hơn.
 * Tính trên ảnh chụp bàn cờ trước khi đẩy. Quân có khiên là mắt xích cuối: khiên đứt chuỗi.
 */
export function lightningChain(state: MatchState, seat: Seat, firstId: number, chainRange: number, max: number): { targets: number[]; blockedBy?: number } {
  const targets = [firstId];
  let cur = state.pieces[firstId];
  if (isShielded(state, firstId)) return { targets: [], blockedBy: firstId };
  while (targets.length < max) {
    const at = ringTile(state, cur);
    const next = state.pieces
      .filter((p) => !targets.includes(p.id) && hittable(state, seat, p) && ringDistance(state, at, ringTile(state, p)) <= chainRange)
      .sort((a, b) => ringDistance(state, at, ringTile(state, a)) - ringDistance(state, at, ringTile(state, b)) || b.prog - a.prog || a.id - b.id)[0];
    if (!next) break;
    if (isShielded(state, next.id)) return { targets, blockedBy: next.id };
    targets.push(next.id);
    cur = next;
  }
  return { targets };
}

/** Ô của vùng cấm: `size` ô liên tiếp bắt đầu cách quân `own` `offset` ô (âm = phía sau), toàn bộ nằm trong `range` ô. */
export function zoneTiles(state: MatchState, own: Piece, offset: number, size: number): number[] {
  const L = loopOf(state), base = ringTile(state, own);
  return Array.from({ length: size }, (_, i) => (((base + offset + i) % L) + L) % L);
}
export function zoneOffsets(state: MatchState, own: Piece, size: number, range: number): number[] {
  const map = getMap(state.mapId);
  const out: number[] = [];
  for (let o = -range; o + size - 1 <= range; o++) {
    const tiles = zoneTiles(state, own, o, size);
    if (tiles.every((t) => map.tiles[t].type !== 'spawn' && !BALANCE.skills.safeTileTypes.includes(map.tiles[t].type))) out.push(o + range); // mã hóa không âm để gửi qua giao thức
  }
  return out;
}

/** Ô có rễ cản quân của ghế `seat` không (vùng của đối thủ). */
export const rootCost = (state: MatchState, seat: Seat, tile: number): number => {
  const zone = (state.zones ?? []).find((z) => !allied(state, z.owner, seat) && z.tiles.includes(tile));
  return zone ? zone.cost : 1;
};

/**
 * Đoạn đi thêm của Phong sau nước đi thường tới `to`: còn trên đường đua, không vướng rễ, và ô đích trống
 * hoặc (khi `capture` và nước thường chưa đá ai) có đúng một quân đối thủ đá được.
 * Không xét bẫy ẩn: bẫy chỉ lộ ra khi nước thường thật sự giẫm phải.
 */
export function strideValid(state: MatchState, piece: Piece, to: number, extra: number, capture = false): boolean {
  const map = getMap(state.mapId), L = map.loopLength;
  // đoạn thêm được lên chuồng (không quá bậc cao nhất)
  if (piece.prog < 0 || to <= piece.prog || to > L - 1 || to + extra > L - 1 + map.players[piece.seat].home.length) return false;
  // đoạn đi thêm chỉ đi ngang cổng: cổng phải mở sẵn mới vào được chuồng
  if (state.config.homeGate && to + extra > L - 1 && !state.gates?.[piece.seat]) return false;
  for (let q = to + 1; q <= to + extra; q++) {
    if (q >= L) {
      const taken = state.pieces.some((p) => p.id !== piece.id && p.seat === piece.seat && p.prog === q);
      if (taken && (q === to + extra || state.config.blocking)) return false;
      continue;
    }
    const tile = tileIndex(map, piece.seat, q);
    if (rootCost(state, piece.seat, tile) > 1) return false;
    const there = piecesOnTile(state, tile, piece.id);
    if (!there.length) continue;
    if (q < to + extra) { if (state.config.blocking) return false; continue; }
    if (noKickTile(state, tile)) continue; // ô an toàn: đứng chung
    const usedCapture = victimsOnTile(state, piece.seat, tileIndex(map, piece.seat, to)).length > 0;
    const victims = dashVictimsOnTile(state, piece, tile);
    if (!capture || usedCapture || there.length !== 1 || victims.length !== 1) return false;
  }
  return true;
}

/** Quân Hỏa Long đá được tại một ô: đối thủ còn chơi, đứng lẻ, không khiên, không ở ô an toàn. */
export const dashVictimsOnTile = (state: MatchState, own: Piece, tile: number): Piece[] =>
  victimsOnTile(state, own.seat, tile).filter((v) => state.seats[v.seat].active && !state.left.includes(v.seat) && !isShielded(state, v.id) && !onSafeTile(state, v));

/** Quân đối thủ Hỏa Long lao tới được từ quân `own`: phía trước trong `range` ô, đứng lẻ, không khiên, không bị chặn đường. */
export function dashTargets(state: MatchState, own: Piece, range: number, exact = range): number[] {
  const map = getMap(state.mapId), L = map.loopLength;
  if (own.prog < 0 || isAsleep(state, own.id)) return [];
  const out: number[] = [];
  for (let d = 1; d <= Math.max(range, exact) && own.prog + d <= L - 1; d++) {
    const tile = tileIndex(map, own.seat, own.prog + d);
    const blocked = piecesOnTile(state, tile, own.id).length > 0;
    if (d <= range || d === exact) for (const v of dashVictimsOnTile(state, own, tile)) out.push(v.id);
    if (blocked && state.config.blocking) break; // không vượt qua quân cản đường
  }
  return out;
}

export interface SkillOption {
  skill: SkillDef;
  /** null = kỹ năng không cần chọn mục tiêu */
  targets: number[] | null;
  targets2?: Record<number, number[]>;
}

export interface ItemOption {
  slot: number;
  item: ItemDef;
  targets: number[] | null;
  /** lựa chọn thứ hai, theo lựa chọn thứ nhất */
  targets2?: Record<number, number[]>;
}

/** `movable(amount)`: cộng thêm vào xúc xắc thì có đi được không; rules cung cấp để tránh phụ thuộc vòng. */
export interface Probe { targetOf?: (piece: Piece, die?: number) => number | null; movable: (amount: number, die?: number, adjusted?: boolean) => boolean; tunable: (amount: number, die: number) => boolean; reversible: (max?: number) => boolean }

type Usable = { targets: number[] | null; targets2?: Record<number, number[]> };
const FACES = [1, 2, 3, 4, 5, 6];

/** Các lựa chọn nếu dùng được lúc này, hoặc undefined nếu không dùng được. */
/** Các ghế đối thủ còn trong trận. */
export const rivalSeats = (state: MatchState, seat: Seat): Seat[] =>
  state.seats.filter((s) => !allied(state, s.seat, seat) && s.active && !state.left.includes(s.seat) && !state.ranking.includes(s.seat)).map((s) => s.seat);

/** Ô có đứng được không: không có quân đối thủ, và quân mình chưa tới 3. */
const freeForOwn = (state: MatchState, piece: Piece, prog: number): boolean => {
  const map = getMap(state.mapId);
  const tile = tileIndex(map, piece.seat, prog);
  const there = state.pieces.filter((p) => p.id !== piece.id && onTrack(state, p) && ringTile(state, p) === tile);
  // 2v2: cũng không đứng chung ô với quân đồng đội (trừ ô an toàn)
  const mates = state.config.teams && !noKickTile(state, tile) && there.some((p) => p.seat !== piece.seat);
  return !there.some((p) => !allied(state, p.seat, piece.seat)) && !mates && there.length < 3;
};

/** Chỗ quân đứng ở đầu `turnsBack` lượt trước, nếu quay về được (lùi lại, ô còn trống). */
export function rewindTarget(state: MatchState, piece: Piece, turnsBack: number): number | null {
  const prog = state.hist?.[piece.seat]?.[turnsBack]?.[piece.id - piece.seat * 4];
  if (prog === undefined || !onTrack(state, piece) || prog < 1 || prog >= piece.prog) return null;
  return freeForOwn(state, piece, prog) ? prog : null;
}

/** Ô xuất quân có nhận thêm một quân của `seat` được không (không có đối thủ đang có khiên đứng đó). */
const spawnOpen = (state: MatchState, seat: Seat, extra: number): boolean => {
  const map = getMap(state.mapId);
  const tile = map.players[seat].spawnIndex;
  const there = state.pieces.filter((p) => onTrack(state, p) && ringTile(state, p) === tile);
  const own = there.filter((p) => p.seat === seat).length;
  return own + extra < 3;
};

const bagOthers = (state: MatchState, seat: Seat, slot: number | undefined) => (state.inventory?.[seat] ?? []).flatMap((id, i) => (i === slot || !ITEMS[id] ? [] : [ITEMS[id]]));

function usable(state: MatchState, def: AbilityDef, probe: Probe, slot?: number): Usable | undefined {
  const { seat, phase, dice, natural, reverse } = state.turn;
  if ((def.activation.phase === 'pre_roll') !== (phase === 'ROLL')) return undefined;
  // đã đi một viên, hoặc đã chọn đi lùi, thì không còn tác động vào xúc xắc
  if (phase === 'MOVE' && (dice?.length !== natural?.length || reverse)) return undefined;

  const effect = def.effects[0];
  const map = getMap(state.mapId);
  const L = map.loopLength;
  // không cộng dồn hiệu ứng cùng loại giữa kỹ năng và vật phẩm trong một lượt chính
  const cls = effectClass(def);
  // vật phẩm (có `slot`) dùng lặp lại miễn đủ năng lượng: không khoá nhóm hiệu ứng (vẫn chặn lần dùng vô ích)
  const item = slot !== undefined;
  if (!item && cls && state.turn.used.includes(cls)) return undefined;
  if (def.activation.mainTurnOnly && !state.turn.main) return undefined;
  const me = seat; // ghế sở hữu quân đang được điều khiển
  let candidates: Piece[] | null = null;
  if (def.target === 'delta' && effect.op === 'tune_die') {
    const base = dice ?? [];
    const two = base.length === 2;
    const targets2: Record<number, number[]> = {};
    for (let delta = -effect.max; delta <= effect.max; delta++) {
      if (!delta) continue;
      const dies = base.flatMap((v, i) => (v + delta >= 1 && v + delta <= 6 && probe.tunable(delta, i) ? [i] : []));
      if (dies.length) targets2[delta] = dies;
    }
    const targets = Object.keys(targets2).map(Number).sort((a, b) => a - b);
    if (!targets.length) return undefined;
    return two ? { targets, targets2 } : { targets };
  }
  if (def.target === 'any_piece' && effect.op === 'tide') {
    if (state.turn.used.includes('forced_move')) return undefined;
    const own = state.pieces.filter((p) => p.seat === me && onTrack(state, p) && !isShielded(state, p.id) && !hasStatus(state, p.id, 'water_phantom') && blockReason(state, p.id, 'water_phantom') === null);
    const targets = [...own, ...tideTargets(state, seat, effect.range, effect.knockback)].map((p) => p.id);
    return targets.length ? { targets } : undefined;
  }
  if (def.target === 'own_piece' && (effect.op === 'quake' || effect.op === 'frost_field')) {
    if (effect.op === 'quake' && state.turn.used.includes('forced_move')) return undefined;
    const targets = state.pieces.filter((p) => p.seat === me && onTrack(state, p) &&
      (effect.op === 'quake' ? quakeVictims(state, p, effect.range).length > 0 || !isShielded(state, p.id) : frostVictims(state, p, effect.bands).length > 0)).map((p) => p.id);
    return targets.length ? { targets } : undefined;
  }
  if (def.target === 'delta' && effect.op === 'adjust_die') {
    if (def.activation.phase === 'pre_roll') {
      // chọn ±1 trước khi tung; chỉ có ích khi có quân đang trên đường chạy
      return state.pieces.some((p) => p.seat === me && p.prog >= 0 && p.prog < L) ? { targets: [-effect.max, effect.max] } : undefined;
    }
    const base = dice ?? [];
    const two = base.length === 2;
    const targets2: Record<number, number[]> = {};
    for (const delta of [-effect.max, effect.max]) {
      const dies = base.flatMap((v, i) => (v + delta >= 1 && v + delta <= 6 && probe.movable(delta, i, true) ? [i] : []));
      if (dies.length) targets2[delta] = dies;
    }
    const targets = Object.keys(targets2).map(Number).sort((a, b) => a - b);
    if (!targets.length) return undefined;
    return two ? { targets, targets2 } : { targets };
  }
  if (def.target === 'trap_spot' && effect.op === 'place_trap') {
    const active = state.traps.filter((t) => t.owner === seat).length;
    if (active >= (effect.maxActive ?? 1)) return undefined;
    const targets2: Record<number, number[]> = {};
    for (const p of state.pieces) {
      if (p.seat !== me || p.prog < 0 || p.prog >= L) continue;
      const offsets: number[] = [];
      for (let k = 0; k <= (effect.behind ?? 0); k++) {
        const prog = p.prog - k;
        if (prog < 0) break;
        const idx = tileIndex(map, p.seat, prog);
        const tile = map.tiles[idx];
        // ô an toàn chỉ đặt được khi đang trống; ô ra quân thì không
        const safe = tile.type === 'safe' || BALANCE.skills.safeTileTypes.includes(tile.type);
        if (tile.type === 'spawn' || (safe && piecesOnTile(state, idx).length) || state.traps.some((t) => t.tile === idx)) continue;
        offsets.push(k);
      }
      if (offsets.length) targets2[p.id] = offsets;
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'stride' && effect.op === 'stride') {
    // sau khi tung, trước khi đi: chọn quân + số ô thêm; cần có nước đi thường mà đoạn thêm hợp lệ
    if (state.turn.reverse || state.turn.stride || state.turn.dice?.length !== state.turn.natural?.length || state.turn.used.includes('die_mod')) return undefined;
    const targets2: Record<number, number[]> = {};
    for (const m of state.turn.moves) {
      const piece = state.pieces[m.pieceId];
      const to = probe.targetOf?.(piece, m.die);
      if (to == null) continue;
      const ok = effect.extra.filter((e) => strideValid(state, piece, to, e, effect.capture));
      if (ok.length) targets2[m.pieceId] = [...new Set([...(targets2[m.pieceId] ?? []), ...ok])].sort((a, b) => a - b);
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'chain' && effect.op === 'chain_lightning') {
    if (state.turn.used.includes('forced_move')) return undefined;
    const targets2: Record<number, number[]> = {};
    for (const own of state.pieces) {
      if (own.seat !== me || !onTrack(state, own)) continue;
      const first = chainFirstTargets(state, seat, own, effect.range);
      if (first.length) targets2[own.id] = first;
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'zone' && effect.op === 'root_zone') {
    if ((state.zones ?? []).filter((z) => z.owner === seat).length >= effect.maxActive) return undefined;
    const targets2: Record<number, number[]> = {};
    for (const own of state.pieces) {
      if (own.seat !== me || !onTrack(state, own)) continue;
      const offs = zoneOffsets(state, own, effect.size, effect.range);
      if (offs.length) targets2[own.id] = offs;
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'dash' && effect.op === 'dragon_dash') {
    if (state.turn.reverse || state.turn.dice?.length !== state.turn.natural?.length) return undefined;
    // 2 xúc xắc: tầm lao là viên lớn nhất, riêng ô cách đúng tổng hai viên cũng tới được (và quét cả đường)
    const natural = state.turn.natural ?? [];
    const sum = natural.reduce((a, b) => a + b, 0);
    const range = state.config.dice === 2 ? Math.max(0, ...natural) : sum;
    const targets2: Record<number, number[]> = {};
    for (const own of state.pieces) {
      if (own.seat !== me) continue;
      const t = dashTargets(state, own, range, sum);
      if (t.length) targets2[own.id] = t;
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (effect.op === 'dual_roll') {
    if (state.turn.used.includes('die_mod') || state.turn.used.includes('reroll') || state.turn.fate) return undefined;
    return { targets: null };
  }
  if (def.target === 'face') {
    return { targets: FACES, targets2: state.config.dice === 2 ? Object.fromEntries(FACES.map((f) => [f, FACES])) : undefined };
  }
  if (def.target === 'swap' && effect.op === 'swap') {
    const targets2: Record<number, number[]> = {};
    for (const own of state.pieces.filter((p) => p.seat === me)) {
      const others = state.pieces.filter((p) => swapProgs(state, own, p, effect.range)).map((p) => p.id);
      if (others.length) targets2[own.id] = others;
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'own_piece') {
    candidates = state.pieces.filter((p) => {
      if (p.seat !== me || p.prog < 0 || p.prog >= L) return false;
      if (effect.op === 'shield') return !isShielded(state, p.id) && blockReason(state, p.id, 'shield') === null;
      if (effect.op === 'status') return blockReason(state, p.id, effect.status) === null && !hasStatus(state, p.id, effect.status);
      if (effect.op === 'cleanse') return hasRemovable(state, p.id, 'cleanse');
      if (effect.op === 'displacement_immunity') return !hasStatus(state, p.id, 'anchor');
      if (effect.op === 'stasis') return !hasStatus(state, p.id, 'stasis');
      if (effect.op === 'on_capture_reward') return !hasStatus(state, p.id, 'bounty');
      if (effect.op === 'ignore_obstacles') return state.turn.ghost !== 'all' && !(state.turn.ghost ?? []).includes(p.id);
      if (effect.op === 'rewind_position') return rewindTarget(state, p, effect.turnsBack) !== null;
      if (effect.op === 'place_barrier') {
        const tile = tileIndex(map, p.seat, p.prog);
        return map.tiles[tile].type !== 'spawn' && map.tiles[tile].type !== 'safe' && !(state.barriers ?? []).some((b) => b.tile === tile) && (state.barriers ?? []).filter((b) => b.owner === seat).length < 6;
      }
      if (effect.op !== 'place_trap') return true;
      const idx = tileIndex(map, p.seat, p.prog);
      // chỉ xét bẫy của chính mình: lựa chọn không được làm lộ bẫy người khác
      return map.tiles[idx].type !== 'spawn' && map.tiles[idx].type !== 'safe' && !state.traps.some((t) => t.owner === seat && t.tile === idx);
    });
  } else if (def.target === 'enemy_piece') {
    candidates = state.pieces.filter((p) => {
      if (allied(state, p.seat, seat) || state.left.includes(p.seat) || hasStatus(state, p.id, 'stealth')) return false;
      if (effect.op === 'move_by') return pushTarget(state, p, effect.steps) !== null && (effect.range === undefined || nearestOwn(state, seat, p) <= effect.range);
      if (effect.op === 'status') {
        if (!(p.prog >= 0 && p.prog < L) || hasStatus(state, p.id, effect.status)) return false;
        const why = blockReason(state, p.id, effect.status);
        if (effect.breakShield && (onSafeTile(state, p) || p.prog < 1)) return false;
        return why === null || (why === 'immune' && (isShielded(state, p.id) || hasStatus(state, p.id, 'reflect')));
      }
      if (effect.op === 'status_area') return p.prog >= 0 && p.prog < L && !onSafeTile(state, p);
      if (effect.op === 'energy_steal') return onTrack(state, p) && (state.energy?.[p.seat] ?? 0) > 0;
      if (effect.op === 'item_steal' || effect.op === 'reveal_inventory') return onTrack(state, p) && (state.inventory?.[p.seat]?.length ?? 0) > 0;
      if (effect.op === 'item_lock') return onTrack(state, p) && !seatHasStatus(state, p.seat, 'item_lock') && blockReason(state, p.id, 'item_lock') === null;
      if (effect.op === 'cooldown_increase') return onTrack(state, p) && !!skillOf(state, p.seat);
      if (effect.op === 'mark_target') return onTrack(state, p) && !hasStatus(state, p.id, 'marked');
      if (effect.op === 'dispel') return hasRemovable(state, p.id, 'dispel');
      if (effect.op === 'sleep') return p.prog >= 0 && p.prog < L && !isAsleep(state, p.id) && !isPaired(state, p) && !onSafeTile(state, p) && (isShielded(state, p.id) || hasStatus(state, p.id, 'reflect') || blockReason(state, p.id, 'sleep') === null) && !(effect.repeatLock && state.lastFrozen?.[seat] === p.id);
      return true;
    });
  }
  if (candidates) return candidates.length ? { targets: candidates.map((p) => p.id) } : undefined;
  if (effect.op === 'modify_die' && !probe.movable(effect.amount)) return undefined;
  if (effect.op === 'reverse' && !probe.reversible(effect.max)) return undefined;
  if (effect.op === 'energy_restore') {
    const hungry = (s: Seat) => (state.energy?.[s] ?? 0) < energyCap(state, s);
    if (!state.config.teams) return hungry(seat) ? { targets: null } : undefined;
    // 2v2: chọn người nhận (mình hoặc đồng đội), mục tiêu là số ghế
    const who = [seat, partnerOf(seat)].filter((s) => !state.left.includes(s) && hungry(s));
    return who.length ? { targets: who } : undefined;
  }
  if (effect.op === 'cooldown_reduce' && (state.cooldowns?.[seat] ?? 0) <= 0) return undefined;
  const rivals = rivalSeats(state, seat);
  if (effect.op === 'energy_steal') return rivals.some((r) => (state.energy?.[r] ?? 0) > 0) ? { targets: null } : undefined;
  if (effect.op === 'item_lock') return rivals.some((r) => !seatHasStatus(state, r, 'item_lock')) ? { targets: null } : undefined;
  if (effect.op === 'cooldown_increase') return rivals.some((r) => !!skillOf(state, r)) ? { targets: null } : undefined;
  if (effect.op === 'reveal_inventory') return rivals.some((r) => (state.inventory?.[r]?.length ?? 0) > 0) ? { targets: null } : undefined;
  if (effect.op === 'item_upgrade') {
    const own = bagOthers(state, seat, slot);
    return own.some((it) => rarityRank(it.rarity) < 5) ? { targets: null } : undefined;
  }
  if (effect.op === 'item_duplicate') {
    const limit = rarityRank(effect.maxRarity);
    return bagOthers(state, seat, slot).some((it) => rarityRank(it.rarity) <= limit) ? { targets: null } : undefined;
  }
  if (effect.op === 'displacement_immunity') return state.pieces.some((p) => p.seat === me && onTrack(state, p) && !hasStatus(state, p.id, 'anchor')) ? { targets: null } : undefined;
  if (effect.op === 'on_capture_reward') return state.pieces.some((p) => p.seat === me && onTrack(state, p) && !hasStatus(state, p.id, 'bounty')) ? { targets: null } : undefined;
  if (effect.op === 'rewind_position') return state.pieces.some((p) => p.seat === me && rewindTarget(state, p, effect.turnsBack) !== null) ? { targets: null } : undefined;
  if (effect.op === 'ignore_obstacles') return state.turn.ghost === 'all' ? undefined : { targets: null };
  if (effect.op === 'force_deploy') {
    const yard = state.pieces.filter((p) => p.seat === me && p.prog === -1).length;
    return yard > 0 && spawnOpen(state, me, 0) ? { targets: null } : undefined;
  }
  if (effect.op === 'split_move') {
    const d = state.turn.dice;
    return d?.length === 1 && state.turn.natural?.length === 1 && !state.turn.reverse && !state.turn.adjusted && d[0] >= 2 ? { targets: null } : undefined;
  }
  return { targets: null };
}

/** Kỹ năng ghế đang đi có thể dùng ngay lúc này, hoặc null. */
export function skillOptionFor(state: MatchState, probe: Probe): SkillOption | null {
  const { seat, skillUsed } = state.turn;
  if (state.status !== 'playing' || skillUsed) return null;
  const skill = skillOf(state, seat);
  if (!skill || seatHasStatus(state, seat, 'silence') || (state.cooldowns?.[seat] ?? 0) > 0 || (state.energy?.[seat] ?? 0) < skill.activation.energyCost) return null;
  const found = usable(state, skill, probe);
  return found ? { skill, ...found } : null;
}

/** Ghế đang đi có kỹ năng nhưng chưa dùng được thì vì sao (chỉ để hiển thị); dùng được hoặc không có kỹ năng thì null. */
export function skillBlockReason(state: MatchState, probe: Probe): string | null {
  const { seat, skillUsed, phase, main } = state.turn;
  const skill = skillOf(state, seat);
  if (state.status !== 'playing' || !skill || skillOptionFor(state, probe)) return null;
  const { activation } = skill;
  const cooldown = state.cooldowns?.[seat] ?? 0, energy = state.energy?.[seat] ?? 0;
  if (skillUsed) return 'đã dùng trong lượt này';
  if (seatHasStatus(state, seat, 'silence')) return 'đang bị câm lặng';
  if (cooldown > 0) return `hồi chiêu còn ${cooldown} lượt`;
  if (energy < activation.energyCost) return `thiếu năng lượng (${energy}/${activation.energyCost})`;
  if ((activation.phase === 'pre_roll') !== (phase === 'ROLL')) return activation.phase === 'pre_roll' ? 'dùng trước khi tung' : 'dùng sau khi tung';
  if (activation.mainTurnOnly && !main) return 'không dùng ở lượt thưởng';
  const me = seat;
  if (!state.pieces.some((p) => p.seat === me && onTrack(state, p))) return 'cần quân trên đường đua';
  return 'chưa có mục tiêu phù hợp';
}

/** Cấp độ ứng với tổng số quân đã đá. */
export const levelForCaptures = (captures: number): number => ENERGY.levels.captures.filter((n) => captures >= n).length;
/** Cấp độ của một ghế trong trận. */
export const levelOf = (s: Pick<MatchState, "stats">, seat: Seat): number => levelForCaptures(s.stats[seat]?.captures ?? 0);
/** Trần năng lượng của một ghế: 100 cộng thêm theo cấp. */
export const energyCap = (s: Pick<MatchState, "stats">, seat: Seat): number => ENERGY.max + levelOf(s, seat) * ENERGY.levels.capPerLevel;

/** Năng lượng phải trả khi dùng vật phẩm: `energyCost` riêng nếu có, không thì theo độ hiếm (vật phẩm hồi năng lượng thì miễn). */
export function itemEnergyCost(item: { rarity: string; effects: { op: string }[]; energyCost?: number }): number {
  if (item.energyCost !== undefined) return item.energyCost;
  if (item.effects.some((e) => e.op === 'energy_restore')) return 0;
  return ENERGY.itemCost[item.rarity] ?? 0;
}

/** Vật phẩm trong túi ghế đang đi dùng được ngay lúc này. */
export function itemOptionsFor(state: MatchState, probe: Probe): ItemOption[] {
  const { seat } = state.turn;
  if (seatHasStatus(state, seat, 'item_lock')) return [];
  if (state.status !== 'playing' || state.turn.fate) return [];
  return (state.inventory?.[seat] ?? []).flatMap((id, slot) => {
    const item = ITEMS[id];
    if (!item) return []; // vật phẩm bị che trong góc nhìn của người khác
    if ((state.energy?.[seat] ?? 0) < itemEnergyCost(item)) return [];
    if (item.usesPerMatch !== undefined && (state.itemUses?.[seat]?.[id] ?? 0) >= item.usesPerMatch) return [];
    const found = usable(state, item, probe, slot);
    return found ? [{ slot, item, ...found }] : [];
  });
}
