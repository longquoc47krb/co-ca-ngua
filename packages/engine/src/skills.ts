// Truy vấn kỹ năng: khiên, điều kiện dùng, mục tiêu hợp lệ. Không biết tên nhân vật hay kỹ năng cụ thể.
import { BALANCE, CHARACTERS, ENERGY, ITEMS, SKILLS, type AbilityDef, type ItemDef, type SkillDef } from '@ccn/content';
import { getMap, tileIndex } from './map';
import { blockReason, hasRemovable, hasStatus, seatHasStatus } from './status';
import type { MatchState, Piece, Seat } from './types';

export const skillOf = (state: MatchState, seat: Seat): SkillDef | null => {
  const id = state.characters?.[seat];
  const over = state.skillOverrides?.[seat];
  return id ? SKILLS[over ?? CHARACTERS[id].skill] : null;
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
const EFFECT_CLASS: Record<string, string> = { modify_die: 'die_mod', adjust_die: 'die_mod', reroll_die: 'reroll', move_by: 'forced_move', shield: 'shield', swap: 'swap', sleep: 'control', stride: 'die_mod', dual_roll: 'die_mod', chain_lightning: 'forced_move' };
export const effectClass = (def: AbilityDef): string | undefined => EFFECT_CLASS[def.effects[0].op];

/** Khoảng cách ngắn nhất (theo ô trên vòng) từ quân `enemy` tới một quân trên đường vòng của `seat`. */
function nearestOwn(state: MatchState, seat: Seat, enemy: Piece): number {
  const map = getMap(state.mapId), L = map.loopLength;
  const e = tileIndex(map, enemy.seat, enemy.prog);
  let best = Infinity;
  for (const p of state.pieces) {
    if (p.seat !== seat || p.prog < 0 || p.prog >= L) continue;
    const d = Math.abs(tileIndex(map, seat, p.prog) - e);
    best = Math.min(best, d, L - d);
  }
  return best;
}

/** Ô của hai quân sau khi đổi chỗ (tính theo đường đi của chủ từng quân), hoặc null nếu không đổi được. */
export function swapProgs(state: MatchState, own: Piece, enemy: Piece, range: number): [number, number] | null {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  const onTrack = (p: Piece) => p.prog >= 0 && p.prog < L;
  if (own.seat === enemy.seat || !onTrack(own) || !onTrack(enemy) || state.left.includes(enemy.seat)) return null;
  if (isShielded(state, enemy.id) || onSafeTile(state, enemy) || onSafeTile(state, own)) return null;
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
  if (piece.prog <= 0 || piece.prog >= L || isShielded(state, piece.id) || isPaired(state, piece) || onSafeTile(state, piece)) return null;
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
/** Quân đang đứng trên ô vòng `tile`. */
export const piecesOnTile = (state: MatchState, tile: number, exceptId?: number): Piece[] =>
  state.pieces.filter((p) => p.id !== exceptId && onTrack(state, p) && ringTile(state, p) === tile);
/** Quân đối thủ bị đá nếu ghế `seat` dừng ở ô vòng `tile`: quân đứng lẻ (cặp thì an toàn). */
export function victimsOnTile(state: MatchState, seat: Seat, tile: number): Piece[] {
  const enemies = piecesOnTile(state, tile).filter((p) => p.seat !== seat);
  return enemies.filter((p) => enemies.filter((o) => o.seat === p.seat).length === 1);
}
/** Quân đối thủ mà kỹ năng tấn công có thể nhắm: trên đường đua, không ở ô an toàn, không phải cặp (khiên vẫn là mục tiêu hợp lệ). */
export const hittable = (state: MatchState, seat: Seat, p: Piece): boolean =>
  p.seat !== seat && !state.left.includes(p.seat) && state.seats[p.seat].active && onTrack(state, p) && p.prog >= 1 && !onSafeTile(state, p) && !isPaired(state, p);

/** Ô lùi `steps` (rút ngắn dần nếu bị chiếm); không về chuồng, không đè quân khác. */
export function forcedBack(state: MatchState, piece: Piece, steps: number): number | null {
  for (let k = steps; k >= 1; k--) {
    const to = piece.prog - k;
    if (to < 0) continue;
    if (!piecesOnTile(state, tileIndex(getMap(state.mapId), piece.seat, to), piece.id).length) return to;
  }
  return null;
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
export const zoneAt = (state: MatchState, tile: number) => (state.zones ?? []).find((z) => z.tiles.includes(tile));

/** Đoạn đi thêm của Phong sau nước đi thường tới `to`: hợp lệ nếu nước đi thường không kích hoạt gì và đoạn thêm đi tiếp được. */
export function strideValid(state: MatchState, piece: Piece, to: number, extra: number): boolean {
  const map = getMap(state.mapId), L = map.loopLength;
  if (piece.prog < 0 || to <= piece.prog || to + extra > L - 1) return false;
  const here = tileIndex(map, piece.seat, to);
  if (victimsOnTile(state, piece.seat, here).length) return false;
  if (state.itemTiles.some((t) => t.tile === here && t.status === 'AVAILABLE')) return false;
  if (state.traps.some((t) => t.tile === here && t.owner !== piece.seat) || zoneAt(state, here)?.owner !== undefined && zoneAt(state, here)!.owner !== piece.seat) return false;
  for (let q = to + 1; q <= to + extra; q++) {
    const occupied = piecesOnTile(state, tileIndex(map, piece.seat, q), piece.id).length > 0;
    if (occupied && (state.config.blocking || q === to + extra)) return false;
  }
  return true;
}

/** Quân đối thủ Hỏa Long lao tới được từ quân `own`: phía trước trong `range` ô, đứng lẻ, không khiên, không bị chặn đường. */
export function dashTargets(state: MatchState, own: Piece, range: number): number[] {
  const map = getMap(state.mapId), L = map.loopLength;
  if (own.prog < 0 || isAsleep(state, own.id)) return [];
  const out: number[] = [];
  for (let d = 1; d <= range && own.prog + d <= L - 1; d++) {
    const tile = tileIndex(map, own.seat, own.prog + d);
    const blocked = piecesOnTile(state, tile, own.id).length > 0;
    for (const v of victimsOnTile(state, own.seat, tile)) {
      if (v.seat !== own.seat && state.seats[v.seat].active && !state.left.includes(v.seat) && !isShielded(state, v.id) && !onSafeTile(state, v)) out.push(v.id);
    }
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
export interface Probe { targetOf?: (piece: Piece, die?: number) => number | null; movable: (amount: number, die?: number, adjusted?: boolean) => boolean; reversible: () => boolean }

type Usable = { targets: number[] | null; targets2?: Record<number, number[]> };
const FACES = [1, 2, 3, 4, 5, 6];

/** Các lựa chọn nếu dùng được lúc này, hoặc undefined nếu không dùng được. */
function usable(state: MatchState, def: AbilityDef, probe: Probe): Usable | undefined {
  const { seat, phase, dice, natural, reverse } = state.turn;
  if ((def.activation.phase === 'pre_roll') !== (phase === 'ROLL')) return undefined;
  // đã đi một viên, hoặc đã chọn đi lùi, thì không còn tác động vào xúc xắc
  if (phase === 'MOVE' && (dice?.length !== natural?.length || reverse)) return undefined;

  const effect = def.effects[0];
  const map = getMap(state.mapId);
  const L = map.loopLength;
  // không cộng dồn hiệu ứng cùng loại giữa kỹ năng và vật phẩm trong một lượt chính
  const cls = effectClass(def);
  if (cls && state.turn.used.includes(cls)) return undefined;
  if (def.activation.mainTurnOnly && !state.turn.main) return undefined;
  let candidates: Piece[] | null = null;
  if (def.target === 'delta' && effect.op === 'adjust_die') {
    if (def.activation.phase === 'pre_roll') {
      // chọn ±1 trước khi tung; chỉ có ích khi có quân đang trên đường chạy
      return state.pieces.some((p) => p.seat === seat && p.prog >= 0 && p.prog < L) ? { targets: [-effect.max, effect.max] } : undefined;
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
      if (p.seat !== seat || p.prog < 0 || p.prog >= L) continue;
      const offsets: number[] = [];
      for (let k = 0; k <= (effect.behind ?? 0); k++) {
        const prog = p.prog - k;
        if (prog < 0) break;
        const idx = tileIndex(map, seat, prog);
        const tile = map.tiles[idx];
        if (tile.type === 'spawn' || BALANCE.skills.safeTileTypes.includes(tile.type) || state.traps.some((t) => t.tile === idx)) continue;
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
      const ok = effect.extra.filter((e) => strideValid(state, piece, to, e));
      if (ok.length) targets2[m.pieceId] = [...new Set([...(targets2[m.pieceId] ?? []), ...ok])].sort((a, b) => a - b);
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'chain' && effect.op === 'chain_lightning') {
    if (state.turn.used.includes('forced_move')) return undefined;
    const targets2: Record<number, number[]> = {};
    for (const own of state.pieces) {
      if (own.seat !== seat || !onTrack(state, own)) continue;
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
      if (own.seat !== seat || !onTrack(state, own)) continue;
      const offs = zoneOffsets(state, own, effect.size, effect.range);
      if (offs.length) targets2[own.id] = offs;
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'dash' && effect.op === 'dragon_dash') {
    if (state.turn.reverse || state.turn.dice?.length !== state.turn.natural?.length) return undefined;
    const range = (state.turn.natural ?? []).reduce((a, b) => a + b, 0);
    const targets2: Record<number, number[]> = {};
    for (const own of state.pieces) {
      if (own.seat !== seat) continue;
      const t = dashTargets(state, own, range);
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
    for (const own of state.pieces.filter((p) => p.seat === seat)) {
      const others = state.pieces.filter((p) => swapProgs(state, own, p, effect.range)).map((p) => p.id);
      if (others.length) targets2[own.id] = others;
    }
    const targets = Object.keys(targets2).map(Number);
    return targets.length ? { targets, targets2 } : undefined;
  }
  if (def.target === 'own_piece') {
    candidates = state.pieces.filter((p) => {
      if (p.seat !== seat || p.prog < 0 || p.prog >= L) return false;
      if (effect.op === 'shield') return !isShielded(state, p.id) && blockReason(state, p.id, 'shield') === null;
      if (effect.op === 'status') return blockReason(state, p.id, effect.status) === null && !hasStatus(state, p.id, effect.status);
      if (effect.op === 'cleanse') return hasRemovable(state, p.id, 'cleanse');
      if (effect.op !== 'place_trap') return true;
      const idx = tileIndex(map, seat, p.prog);
      // chỉ xét bẫy của chính mình: lựa chọn không được làm lộ bẫy người khác
      return map.tiles[idx].type !== 'spawn' && !state.traps.some((t) => t.owner === seat && t.tile === idx);
    });
  } else if (def.target === 'enemy_piece') {
    candidates = state.pieces.filter((p) => {
      if (p.seat === seat || state.left.includes(p.seat)) return false;
      if (effect.op === 'move_by') return pushTarget(state, p, effect.steps) !== null && (effect.range === undefined || nearestOwn(state, seat, p) <= effect.range);
      if (effect.op === 'status') {
        if (!(p.prog >= 0 && p.prog < L) || hasStatus(state, p.id, effect.status)) return false;
        const why = blockReason(state, p.id, effect.status);
        if (effect.breakShield) return !onSafeTile(state, p) && p.prog >= 1 && (why === null || (why === 'immune' && isShielded(state, p.id)));
        return why === null;
      }
      if (effect.op === 'dispel') return hasRemovable(state, p.id, 'dispel');
      if (effect.op === 'sleep') return p.prog >= 0 && p.prog < L && !isAsleep(state, p.id) && !isShielded(state, p.id) && !isPaired(state, p) && !onSafeTile(state, p) && blockReason(state, p.id, 'sleep') === null && !(effect.repeatLock && state.lastFrozen?.[seat] === p.id);
      return true;
    });
  }
  if (candidates) return candidates.length ? { targets: candidates.map((p) => p.id) } : undefined;
  if (effect.op === 'modify_die' && !probe.movable(effect.amount)) return undefined;
  if (effect.op === 'reverse' && !probe.reversible()) return undefined;
  if (effect.op === 'energy_restore' && (state.energy?.[seat] ?? 0) >= ENERGY.max) return undefined;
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

/** Năng lượng phải trả khi dùng vật phẩm (theo độ hiếm; vật phẩm hồi năng lượng thì miễn). */
export function itemEnergyCost(item: { rarity: string; effects: { op: string }[] }): number {
  if (item.effects.some((e) => e.op === 'energy_restore')) return 0;
  return ENERGY.itemCost[item.rarity] ?? 0;
}

/** Vật phẩm trong túi ghế đang đi dùng được ngay lúc này. */
export function itemOptionsFor(state: MatchState, probe: Probe): ItemOption[] {
  const { seat, itemUsed } = state.turn;
  if (state.status !== 'playing' || itemUsed || state.turn.fate) return [];
  return (state.inventory?.[seat] ?? []).flatMap((id, slot) => {
    const item = ITEMS[id];
    if (!item) return []; // vật phẩm bị che trong góc nhìn của người khác
    if ((state.energy?.[seat] ?? 0) < itemEnergyCost(item)) return [];
    const found = usable(state, item, probe);
    return found ? [{ slot, item, ...found }] : [];
  });
}
