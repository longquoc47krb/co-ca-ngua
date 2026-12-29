import { getMap, tileIndex } from './map';
import { ITEMS, ITEM_CONFIG, STATUSES, type AbilityDef, type AiWhen } from '@ccn/content';
import { abilityChoices, apply, itemOptions, movesFor, skillOption, targetFor, targetProg, validateAction, victimsAt } from './rules';
import { forcedBack, frostNearest, frostVictims, isShielded, itemEnergyCost, phantomSpot } from './skills';
import type { Action, GameEvent, MatchState, MoveOption, Piece, Seat } from './types';
import type { Rng } from './rng';
import { allied } from './teams';
import { mateOf } from './targeting';

export type BotLevel = 'easy' | 'medium' | 'hard';

export type MoveAction = Extract<Action, { type: 'move' }>;
const sum = (values: number[]) => values.reduce((a, c) => a + c, 0);

/** Số quân đối thủ đứng sau trong tầm một lần tung (ước lượng nhanh, bỏ qua luật chặn). */
/** Số quân của `seat` đang nằm trong tầm đá của quân đối thủ `target` ở lượt tới (quân không có khiên). */
function dangerFrom(state: MatchState, seat: Seat, target: { seat: Seat; prog: number }): number {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  if (target.prog < 0 || target.prog >= L) return 0;
  const idx = tileIndex(map, target.seat, target.prog);
  let n = 0;
  for (const p of state.pieces) {
    if (p.seat !== seat || p.prog < 0 || p.prog >= L || isShielded(state, p.id)) continue;
    const dist = (tileIndex(map, seat, p.prog) - idx + L) % L;
    if (dist >= 1 && dist <= 6 * state.config.dice) n += 1;
  }
  return n;
}

function opponentThreats(state: MatchState, seat: Seat, prog: number): number {
  const map = getMap(state.mapId);
  const L = map.loopLength;
  if (prog < 0 || prog >= L) return 0;
  const idx = tileIndex(map, seat, prog);
  let n = 0;
  for (const p of state.pieces) {
    if (allied(state, p.seat, seat) || p.prog < 0 || p.prog >= L) continue;
    const dist = (idx - tileIndex(map, p.seat, p.prog) + L) % L;
    if (dist >= 1 && dist <= 6 * state.config.dice) n += 1;
  }
  return n;
}

function pick<T>(arr: T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length)];
}

const asMove = (m: MoveOption): MoveAction => ({ type: 'move', ...m });

/** Chọn nước đi trong pha MOVE. */
export function chooseMove(state: MatchState, level: BotLevel, rng: Rng): MoveAction {
  const seat = state.turn.seat;
  const moves = state.turn.moves;
  if (moves.length === 1) return asMove(moves[0]);
  const L = getMap(state.mapId).loopLength;

  if (level === 'easy') {
    if (rng() < 0.25) return asMove(pick(moves, rng));
    // vào đích > đá > ra quân > quân xa nhất
    const scored = moves.map((m) => {
      const piece = state.pieces[m.pieceId];
      const to = targetProg(state, piece, m.die) as number;
      const opens = state.config.homeGate && to === L - 1 && !state.gates?.[piece.seat];
      const cat = to >= L || opens ? 3 : victimsAt(state, seat, to).length ? 2 : piece.prog === -1 ? 1 : 0;
      return { m, cat, far: piece.prog };
    });
    scored.sort((a, b) => b.cat - a.cat || b.far - a.far);
    if (scored[0].cat === 2 && rng() < 0.3) return asMove(pick(moves, rng));
    return asMove(scored[0].m);
  }

  if (level === 'hard') return chooseRacer(state, seat, expectedLoss);

  // medium: cùng thứ tự ưu tiên nhưng ước lượng nguy hiểm sơ sài và hay đi ngẫu hứng
  if (rng() < MEDIUM_NOISE) return asMove(pick(moves, rng));
  return chooseRacer(state, seat, roughLoss);
}

/** Trọng số của bot Vừa/Khó, chỉnh bằng `pnpm sim`. */
const MEDIUM_NOISE = 0.1;
/** Trọng số AI đội (chỉ áp dụng khi chơi 2v2): `mateBlock` phạt đứng vào tầm hạ cánh của đồng đội, `mateRisk` nguy cơ cho quân đồng đội, `completed` người hoàn thành 4/4. */
export const TEAM_W: { mateBlock: number; mateRisk: number; completed: number } = { mateBlock: 4, mateRisk: 0.5, completed: 400 };
const W = { zone: 12, home: 100, capture: 40, victim: 1, spawn: 40, lead: 0.3, step: 0.5, risk: 2, keep: 10, box: 15, deny: 24, homeBonus: 35, danger: 10, gate: 60 };

/** Mọi kết quả tung có thể, kèm xác suất. */
function rolls(count: 1 | 2): { dice: number[]; p: number }[] {
  const faces = [1, 2, 3, 4, 5, 6];
  if (count === 1) return faces.map((a) => ({ dice: [a], p: 1 / 6 }));
  return faces.flatMap((a) => faces.filter((c) => c >= a).map((c) => ({ dice: [a, c], p: (a === c ? 1 : 2) / 36 })));
}

/**
 * Tổng giá trị kỳ vọng bị mất ở lượt tới: với từng đối thủ và từng mặt xúc xắc, quân nào của mình
 * đang đá được (theo đúng luật, gồm luật chặn). Chỉ dùng thông tin công khai, không đọc `state.rng`.
 */
function captureChance(state: MatchState, seat: Seat): Map<number, number> {
  const chance = new Map<number, number>(); // pieceId → xác suất bị đá
  for (const s of state.seats) {
    if (!s.active || allied(state, s.seat, seat) || state.left.includes(s.seat) || state.ranking.includes(s.seat)) continue;
    const hits = new Map<number, number>();
    for (const { dice, p } of rolls(state.config.dice)) {
      const roll = { dice, natural: dice };
      const threatened = new Set<number>();
      for (const m of movesFor(state, s.seat, roll)) {
        const to = targetFor(state, state.pieces[m.pieceId], roll, m.die) as number;
        // quân có khiên không bị đá (khiên phản chấn vẫn cho tới ô nhưng kẻ đá bị bật lùi)
        for (const victim of victimsAt(state, s.seat, to)) if (victim.seat === seat && !isShielded(state, victim.id)) threatened.add(victim.id);
      }
      for (const id of threatened) hits.set(id, (hits.get(id) ?? 0) + p);
    }
    for (const [id, p] of hits) chance.set(id, 1 - (1 - (chance.get(id) ?? 0)) * (1 - p));
  }
  return chance;
}

function expectedLoss(state: MatchState, seat: Seat): number {
  let loss = 0;
  for (const [id, p] of captureChance(state, seat)) loss += p * (state.pieces[id].prog + W.keep);
  return loss;
}

function roughLoss(state: MatchState, seat: Seat): number {
  let loss = 0;
  for (const p of state.pieces) {
    if (p.seat === seat && !isShielded(state, p.id)) loss += Math.min(1, opponentThreats(state, seat, p.prog) / 6) * (p.prog + W.keep);
  }
  return loss;
}

type Loss = (s: MatchState, seat: Seat) => number;

/**
 * AI đội: (1) không đứng vào tầm hạ cánh 1-6 ô trước quân đồng đội (quân đồng đội không dừng chung ô được),
 * (2) giảm nguy cơ cho quân đồng đội (đá kẻ đang rình họ), (3) hoàn thành 4/4 tăng tiến độ 8/8 của đội.
 * Chỉ dùng thông tin công khai trên bàn cờ (vị trí quân), không đọc túi đồ/bẫy ẩn của đối thủ.
 */
let teamAwareSeats: ReadonlySet<Seat> | null = null;
/** Giới hạn AI đội cho một số ghế (null = mọi ghế). Chỉ dùng để so sánh trong mô phỏng. */
export const setTeamAware = (seats: readonly Seat[] | null) => { teamAwareSeats = seats && new Set(seats); };
function teamTerms(before: MatchState, res: { state: MatchState; events: GameEvent[] }, seat: Seat, to: number, piece: Piece): number {
  const map = getMap(before.mapId);
  const L = map.loopLength;
  const mate = mateOf(before, seat);
  let v = 0;
  if (res.events.some((e) => e.type === 'player_completed' && e.seat === seat)) v += TEAM_W.completed;
  if (mate === null) return v;
  if (to >= 0 && to < L) {
    const idx = tileIndex(map, piece.seat, to);
    for (const p of before.pieces) {
      if (p.seat !== mate || p.prog < 0 || p.prog >= L) continue;
      const ahead = (idx - tileIndex(map, mate, p.prog) + L) % L; // ô này nằm cách quân đồng đội bao nhiêu ô phía trước
      if (ahead >= 1 && ahead <= 6 * before.config.dice) v -= TEAM_W.mateBlock * (1 - (ahead - 1) / (6 * before.config.dice)) * (1 + p.prog / L);
    }
  }
  v += TEAM_W.mateRisk * W.risk * (roughLoss(before, mate) - roughLoss(res.state, mate));
  return v;
}

/** Điểm của một nước: phần được (lên chuồng, đá, ra quân) trừ nguy cơ; 2 xúc xắc thì tính cả nước dùng viên còn lại. */
function moveScore(state: MatchState, seat: Seat, move: MoveOption, lossOf: Loss): number {
  const L = getMap(state.mapId).loopLength;
  const piece = state.pieces[move.pieceId];
  const to = targetProg(state, piece, move.die) as number;
  let res = apply(state, asMove(move));
  // đang chọn vật phẩm: xem như nhận món đầu để tính tiếp
  if (res.state.draft) res = { state: apply(res.state, { type: 'draft_timeout', draftId: res.state.draft.id }).state, events: res.events };
  let v = piece.prog * W.lead + (piece.prog < 0 ? 0 : (to - piece.prog) * W.step);
  if (to >= L) v += W.home;
  if (piece.prog === -1) v += W.spawn;
  for (const e of res.events) {
    if (e.type === 'captured') v += W.capture + e.fromProg * W.victim;
    // lên bậc chuồng cao nhất còn trống: được thêm lượt
    if (e.type === 'home_bonus') v += W.homeBonus;
    // mở cổng chuồng của phe mình (chỉ xảy ra một lần nên mở rồi thì hết ưu tiên)
    if (e.type === 'home_gate_opened') v += allied(state, e.seat, seat) ? W.gate : -W.gate;
    // nhặt được hộp; không quan tâm trong hộp có gì
    if (e.type === 'item_gained' && state.inventory[seat].length < ITEM_CONFIG.inventory.maxSlots) v += W.box;
  }
  if (res.events.some((e) => e.type === 'finished')) v += 10_000;
  if (state.config.teams && (teamAwareSeats === null || teamAwareSeats.has(seat))) v += teamTerms(state, res, seat, to, piece);
  if (res.state.status !== 'playing') return v;
  const next = res.state.turn;
  if (next.seat === seat && next.phase === 'MOVE' && next.moves.length) return v + bestScore(res.state, seat, lossOf);
  return v - lossOf(res.state, seat) * W.risk;
}

const bestScore = (state: MatchState, seat: Seat, lossOf: Loss): number =>
  state.turn.moves.reduce((best, m) => Math.max(best, moveScore(state, seat, m, lossOf)), -Infinity);

function chooseRacer(state: MatchState, seat: Seat, lossOf: Loss): MoveAction {
  let best = state.turn.moves[0], bestV = -Infinity;
  for (const m of state.turn.moves) {
    const v = moveScore(state, seat, m, lossOf);
    if (v > bestV) { bestV = v; best = m; }
  }
  return asMove(best);
}

/** Kỹ năng hoặc vật phẩm đáng dùng lúc này (theo ngưỡng `ai.min` trong content), hoặc null. */
type Choice = { target?: number; target2?: number };

function chooseAbility(state: MatchState, level: BotLevel, rng: Rng): Action | null {
  const skill = skillOption(state);
  const candidates = [
    ...(skill ? [{
      def: skill.skill as AbilityDef, choices: abilityChoices(skill),
      make: (c: Choice): Action => ({ type: 'use_skill', ...c }),
    }] : []),
    ...itemOptions(state).map((o) => ({ def: o.item as AbilityDef, choices: abilityChoices(o), make: (c: Choice): Action => ({ type: 'use_item', slot: o.slot, ...c }) })),
  ];
  // ưu tiên cao xét trước (sort ổn định nên cùng mức giữ thứ tự cũ: kỹ năng trước vật phẩm)
  candidates.sort((a, b) => (b.def.ai.priority ?? 50) - (a.def.ai.priority ?? 50));
  for (const c of candidates) {
    if (level === 'easy' && rng() < 0.5) continue;
    // bản thứ hai của cùng vật phẩm trong một lượt gần như luôn phí (thêm lượt, khiên… không cộng dồn)
    if (state.turn.itemsUsed?.includes(c.def.id) && c.def.id.startsWith('item.')) continue;
    // giữ năng lượng cho món ưu tiên cao hơn trong túi: món phụ không được tiêu lẹm vào phần đó
    if (level !== 'easy' && c.def.id.startsWith('item.') && !keepsReserve(state, c.def)) continue;
    if (level !== 'easy' && c.def.ai.when && !c.def.ai.when.some((w) => situation(state, w))) continue;
    const action = judge(state, level, c.def, c.choices, c.make);
    if (action) return action;
  }
  return null;
}

/** Dùng `def` xong còn đủ năng lượng cho món ưu tiên cao hơn đang nằm trong túi không. */
function keepsReserve(state: MatchState, def: AbilityDef): boolean {
  const seat = state.turn.seat;
  const item = ITEMS[def.id];
  if (!item) return true;
  const mine = item.ai.priority ?? 50;
  const cost = itemEnergyCost(item);
  if (cost === 0) return true;
  const reserve = Math.max(0, ...(state.inventory[seat] ?? []).filter((id) => id !== def.id && ITEMS[id] && (ITEMS[id].ai.priority ?? 50) > mine).map((id) => itemEnergyCost(ITEMS[id])));
  return (state.energy[seat] ?? 0) - cost >= reserve;
}

/** Tình huống khai báo trong `ai.when` của content. */
export function situation(state: MatchState, when: AiWhen): boolean {
  const seat = state.turn.seat;
  const L = getMap(state.mapId).loopLength;
  const progOf = (v: Seat) => state.pieces.filter((p) => p.seat === v).reduce((t, p) => t + Math.max(0, Math.min(p.prog + 1, L)), 0);
  const foes = state.seats.filter((s) => s.active && !allied(state, s.seat, seat) && !state.left.includes(s.seat) && !state.ranking.includes(s.seat)).map((s) => s.seat);
  const mine = progOf(seat), best = Math.max(0, ...foes.map(progOf));
  switch (when) {
    case 'behind': return best - mine >= 6;
    case 'leading': return mine - best >= 6;
    case 'enemy_near_goal': return state.pieces.some((p) => foes.includes(p.seat) && p.prog >= L * 0.6 && p.prog < L);
    case 'own_threatened': return state.pieces.some((p) => p.seat === seat && p.prog >= 0 && p.prog < L && opponentThreats(state, seat, p.prog) > 0);
    case 'early': return state.pieces.filter((p) => p.seat === seat && p.prog >= 0).length <= 1;
    case 'late': return state.pieces.some((p) => p.seat === seat && p.prog >= L * 0.6);
  }
}

/** Giá trị gần đúng của một mặt xúc xắc cho `seat` (nước tốt nhất theo luật hiện hành), không cần RNG. */
function faceValue(state: MatchState, seat: Seat, dice: number[]): number {
  const L = getMap(state.mapId).loopLength;
  const roll = { dice, natural: dice };
  let best = -1;
  for (const m of movesFor(state, seat, roll)) {
    const piece = state.pieces[m.pieceId];
    const to = targetFor(state, piece, roll, m.die) as number;
    let v = (piece.prog < 0 ? 0 : to - piece.prog) * W.step + (piece.prog === -1 ? W.spawn : 0) + (to >= L ? W.home : 0);
    for (const x of victimsAt(state, seat, to)) v += W.capture + x.prog * W.victim;
    if (state.config.homeGate && to === L - 1 && !state.gates?.[piece.seat]) v += W.gate;
    best = Math.max(best, v);
  }
  return best < 0 ? -W.keep : best;
}

/** Xác suất (cộng dồn qua các đối thủ) có quân đối thủ dừng đúng trong vùng cấm ở lượt tới, nhân giá trị bị kéo lùi. */
function zoneValue(state: MatchState, seat: Seat, _choice: Choice): number {
  const zone = state.zones[state.zones.length - 1];
  if (!zone) return 0;
  const map = getMap(state.mapId);
  let value = 0;
  for (const s of state.seats) {
    if (!s.active || allied(state, s.seat, seat) || state.left.includes(s.seat) || state.ranking.includes(s.seat)) continue;
    let hit = 0;
    for (const { dice, p } of rolls(state.config.dice)) {
      const roll = { dice, natural: dice };
      if (movesFor(state, s.seat, roll).some((m) => { const to = targetFor(state, state.pieces[m.pieceId], roll, m.die) as number; return to < map.loopLength && zone.tiles.includes(tileIndex(map, s.seat, to)); })) hit += p;
    }
    value += hit;
  }
  return value;
}

const NEW_OPS = new Set<string>(['energy_steal', 'item_steal', 'item_lock', 'item_upgrade', 'item_duplicate', 'displacement_immunity', 'place_barrier', 'rewind_position', 'cooldown_increase', 'stasis', 'mark_target', 'on_capture_reward', 'force_deploy', 'split_move', 'reveal_inventory', 'reveal_traps', 'ignore_obstacles', 'random_effect', 'status_area']);

/** Định giá các vật phẩm cơ chế mới bằng luật đơn giản (ngưỡng thận trọng: thà không dùng còn hơn phí vật phẩm). */
function judgeNew(state: MatchState, _level: BotLevel, def: AbilityDef, choices: Choice[], make: (choice: Choice) => Action): Action | null {
  const seat = state.turn.seat;
  const effect = def.effects[0];
  if (!choices.length) return null;
  const L = getMap(state.mapId).loopLength;
  const bag = state.inventory[seat] ?? [];
  const onBoard = (p: { prog: number }) => p.prog >= 0 && p.prog < L;
  const foes = state.seats.filter((s) => s.active && !allied(state, s.seat, seat) && !state.left.includes(s.seat) && !state.ranking.includes(s.seat)).map((s) => s.seat);
  const bagOf = (v: Seat) => (state.inventory[v] ?? []).length;
  const seatOf = (c: Choice) => state.pieces[c.target as number]?.seat as Seat;
  const best = (score: (c: Choice) => number, min: number): Action | null => {
    let pick: Choice | null = null, top = min;
    for (const c of choices) { const v = score(c); if (v >= top) { top = v; pick = c; } }
    return pick ? make(pick) : null;
  };
  const all = (effect as { all?: boolean }).all === true;

  switch (effect.op) {
    case 'energy_steal':
      if (all) return foes.reduce<number>((t, v) => t + (state.energy[v] ?? 0), 0) >= 60 ? make(choices[0]) : null;
      return best((c) => state.energy[seatOf(c)] ?? 0, 30);
    case 'item_steal':
      return bag.length >= ITEM_CONFIG.inventory.maxSlots ? null : best((c) => bagOf(seatOf(c)), 1);
    case 'item_lock':
      if (all) return foes.reduce<number>((t, v) => t + bagOf(v), 0) >= 3 ? make(choices[0]) : null;
      return best((c) => bagOf(seatOf(c)), 2);
    case 'item_upgrade': return bag.length >= 2 ? make(choices[0]) : null;
    case 'item_duplicate': return bag.length >= 2 && bag.length < ITEM_CONFIG.inventory.maxSlots ? make(choices[0]) : null;
    case 'displacement_immunity':
    case 'stasis': {
      // che quân của mình đang bị đuổi sát và đã đi được một đoạn
      const risk = (p: { prog: number; id: number }) => (onBoard(p) && p.prog >= L / 4 && !isShielded(state, p.id) ? opponentThreats(state, seat, p.prog) * p.prog : 0);
      if (def.target === 'self') return state.pieces.some((p) => p.seat === seat && risk(p) > 0) ? make(choices[0]) : null;
      return best((c) => risk(state.pieces[c.target as number]), 1);
    }
    case 'place_barrier':
      return best((c) => { const p = state.pieces[c.target as number]; return p && onBoard(p) && p.prog >= 4 ? opponentThreats(state, seat, p.prog) : 0; }, 1);
    case 'cooldown_increase': {
      const ready = (v: Seat) => !!state.characters[v] && (state.cooldowns[v] ?? 0) === 0;
      if (all) return foes.some(ready) ? make(choices[0]) : null;
      return best((c) => (ready(seatOf(c)) ? 1 : 0), 1);
    }
    case 'mark_target': {
      // xác suất quân đối thủ bị đá ở lượt tới (tính từ phía chủ quân đó), không phải quân mình
      const hit = (v: Seat) => captureChance(state, v);
      if (all) return foes.some((v) => [...hit(v).values()].some((x) => x >= 0.2)) ? make(choices[0]) : null;
      return best((c) => hit(seatOf(c)).get(c.target as number) ?? 0, 0.15);
    }
    case 'on_capture_reward':
      // thưởng khi mình đá: cần có quân đối thủ dễ bị đá (trước đây nhầm sang quân mình bị đá)
      return foes.some((v) => Math.max(0, ...captureChance(state, v).values()) >= 0.25) ? make(choices[0]) : null;
    case 'force_deploy': {
      const count = (effect as { count?: number }).count ?? 1;
      const mine = state.pieces.filter((p) => p.seat === seat);
      return mine.filter((p) => p.prog === -1).length >= count && mine.filter(onBoard).length <= 1 ? make(choices[0]) : null;
    }
    case 'split_move': {
      const after = apply(state, make(choices[0])).state;
      const now = state.turn.moves.length ? bestScore(state, seat, roughLoss) : -2;
      return bestScore(after, seat, roughLoss) - now >= 2 ? make(choices[0]) : null;
    }
    case 'reveal_traps':
      // có bẫy đối thủ trên bàn: phá (Cần Dò) hoặc soi để tránh (Máy Dò)
      return state.traps.some((t) => !allied(state, t.owner, seat)) ? make(choices[0]) : null;
    case 'ignore_obstacles': {
      // có chướng ngại hoặc bẫy đối thủ nằm trong 12 ô trước một quân của mình
      const map = getMap(state.mapId);
      const hazard = new Set([...state.barriers.filter((b) => !allied(state, b.owner, seat)).map((b) => b.tile), ...state.traps.filter((t) => !allied(state, t.owner, seat)).map((t) => t.tile)]);
      if (!hazard.size) return null;
      return best((c) => {
        const ps = c.target === undefined ? state.pieces.filter((p) => p.seat === seat && onBoard(p)) : [state.pieces[c.target]];
        return ps.some((p) => { for (let k = 1; k <= 12 && p.prog + k < L; k++) if (hazard.has(tileIndex(map, p.seat, p.prog + k))) return true; return false; }) ? 1 : 0;
      }, 1);
    }
    case 'reveal_inventory':
      // chỉ là thông tin: dùng khi túi đối thủ có món đáng sợ
      return best((c) => (c.target === undefined ? Math.max(0, ...foes.map(bagOf)) : bagOf(seatOf(c))), 2);
    case 'rewind_position':
      // lùi về chỗ cũ khi đỡ được rủi ro bị đá nhiều hơn phần đường mất đi
      return best((c) => {
        const after = apply(state, make(c)).state;
        const lost = state.pieces.reduce((t, p) => t + (p.seat === seat ? Math.max(0, p.prog - after.pieces[p.id].prog) : 0), 0);
        return (roughLoss(state, seat) - roughLoss(after, seat)) * W.risk - lost * W.step;
      }, 3);
    case 'status_area': {
      // tổng giá trị các quân đối thủ bị Chậm, quân càng gần đích càng đáng
      return best((c) => {
        const r = apply(state, make(c));
        return r.events.reduce((t, e) => {
          if (e.type !== 'status_applied') return t;
          const p = state.pieces[(e as { pieceId: number }).pieceId];
          return p && !allied(state, p.seat, seat) ? t + 1 + 2 * Math.max(0, p.prog) / L : t;
        }, 0);
      }, 2);
    }
    case 'random_effect': return make(choices[0]);
    default: return null;
  }
}

function judge(state: MatchState, level: BotLevel, def: AbilityDef, choices: Choice[], make: (choice: Choice) => Action): Action | null {
  const seat = state.turn.seat;
  const lossOf = level === 'hard' ? expectedLoss : roughLoss;
  const min = def.ai.min;
  const effect = def.effects[0];

  if (effect.op === 'reroll_die') {
    if (state.turn.moves.length === 0) return make({});
    // nước tốt nhất chẳng được gì hơn việc nhích quân: đổi mặt xúc xắc
    const dice = state.turn.dice as number[];
    const gain = bestScore(state, seat, lossOf) - Math.max(...state.turn.legal.map((id) => state.pieces[id].prog * W.lead)) - sum(dice) * W.step;
    return sum(dice) <= 3 * dice.length && gain < min ? make({}) : null;
  }
  if (effect.op === 'adjust_die' && state.turn.phase === 'ROLL') {
    // chọn trước khi tung nên không biết kết quả: +1 để tiến nhanh hơn (đơn giản, chưa tính rủi ro)
    return choices.some((c) => c.target === 1) ? make({ target: 1 }) : null;
  }
  if (effect.op === 'adjust_die' || effect.op === 'tune_die') {
    // thử từng cách chỉnh, chọn cách cho nước đi tốt nhất
    const now = state.turn.moves.length ? bestScore(state, seat, lossOf) : -min;
    let best: Choice | null = null, bestGain = min;
    for (const choice of choices) {
      const gain = bestScore(apply(state, make(choice)).state, seat, lossOf) - now;
      if (gain >= bestGain) { bestGain = gain; best = choice; }
    }
    return best ? make(best) : null;
  }
  if (effect.op === 'modify_die' || effect.op === 'reverse') {
    const after = apply(state, make({})).state;
    const now = state.turn.moves.length ? bestScore(state, seat, lossOf) : -min;
    return bestScore(after, seat, lossOf) - now >= min ? make({}) : null;
  }

  if (effect.op === 'dual_roll') {
    // giá trị kỳ vọng của việc được chọn một trong hai kết quả so với một kết quả
    const faces = rolls(state.config.dice);
    const v = faces.map(({ dice }) => faceValue(state, seat, dice));
    let one = 0, two = 0;
    faces.forEach((a, i) => { one += a.p * v[i]; faces.forEach((b, j) => { two += a.p * b.p * Math.max(v[i], v[j]); }); });
    return two - one >= min ? make({}) : null;
  }
  if (effect.op === 'stride' || effect.op === 'dragon_dash') {
    const now = state.turn.moves.length ? bestScore(state, seat, lossOf) : 0;
    let best: Choice | null = null, bestGain = min;
    for (const choice of choices) {
      const after = apply(state, make(choice));
      let gain: number;
      if (effect.op === 'stride') gain = bestScore(after.state, seat, lossOf) - now;
      else {
        // Hỏa Long: giá trị của cú đá trừ đi nước đi thường tốt nhất mà ta bỏ lỡ
        const hits = after.events.filter((e) => e.type === 'captured') as { fromProg: number }[];
        const own = state.pieces[choice.target!];
        const moved = after.events.find((e) => e.type === 'moved') as { to: number } | undefined;
        gain = hits.reduce((sum, h) => sum + W.capture + h.fromProg * W.victim, 0) + (moved ? (moved.to - own.prog) * W.step : 0) - lossOf(after.state, seat) * W.risk - now;
      }
      if (gain >= bestGain) { bestGain = gain; best = choice; }
    }
    return best ? make(best) : null;
  }

  // cơ chế vật phẩm mới: máy chưa biết định giá nên bỏ qua (người chơi mới dùng)
  if (NEW_OPS.has(effect.op)) {
    const action = judgeNew(state, level, def, choices, make);
    // chốt chặn: máy không bao giờ gửi hành động mà luật từ chối
    try { if (action) validateAction(state, seat, action); } catch { return null; }
    return action;
  }
  if (effect.op === 'cooldown_reduce') return (state.cooldowns[seat] ?? 0) > 0 ? make({}) : null;
  if (effect.op === 'extra_turn') return make({});
  if (effect.op === 'energy_restore') {
    // 2v2: mục tiêu là ghế nhận — chọn người đang ít năng lượng nhất
    const best = [...choices].sort((a, b) => (state.energy[a.target ?? seat] ?? 0) - (state.energy[b.target ?? seat] ?? 0))[0];
    return (state.energy[best?.target ?? seat] ?? 0) <= 60 ? make(best ?? {}) : null;
  }

  // có lựa chọn: lấy cái lợi nhất
  let best: Choice | null = null, bestValue = min;
  for (const choice of choices) {
    const target = choice.target as number;
    let value: number;
    // đánh vào quân có khiên chỉ làm vỡ khiên
    if (def.target === 'enemy_piece' && effect.op !== 'dispel' && isShielded(state, target)) value = state.pieces[target].prog / 6;
    else if (effect.op === 'place_trap') {
      value = opponentThreats(state, seat, state.pieces[target].prog - (choice.target2 ?? 0)); // càng nhiều quân đang bám theo càng dễ dính
    } else {
      const after = apply(state, make(choice)).state;
      const saved = () => lossOf(state, seat) - lossOf(after, seat);
      if (effect.op === 'choose_die') {
        value = after.turn.seat === seat && after.turn.phase === 'MOVE' ? bestScore(after, seat, lossOf) : -Infinity;
      } else if (effect.op === 'swap') {
        const own = state.pieces[target], other = state.pieces[choice.target2!];
        value = after.pieces[own.id].prog - own.prog + (other.prog - after.pieces[other.id].prog) / 2 + saved();
      } else if (effect.op === 'chain_lightning' || effect.op === 'root_zone') {
        if (effect.op === 'chain_lightning') {
          // tổng tiến độ thực sự làm mất của đối thủ, quân càng gần đích càng đáng
          const L = getMap(state.mapId).loopLength;
          value = state.pieces.reduce((t, p) => t + (!allied(state, p.seat, seat) ? Math.max(0, p.prog - after.pieces[p.id].prog) * (1 + 2 * Math.max(0, p.prog) / L) : 0), 0);
        } else {
          value = zoneValue(after, seat, choice) * W.zone;
        }
      } else if (effect.op === 'quake' || (effect.op === 'tide' && !allied(state, state.pieces[target].seat, seat))) {
        // tiến độ đối thủ mất đi, quân càng gần đích càng đáng
        const L = getMap(state.mapId).loopLength;
        value = state.pieces.reduce((t, p) => t + (!allied(state, p.seat, seat) ? Math.max(0, p.prog - after.pieces[p.id].prog) * (1 + 2 * Math.max(0, p.prog) / L) : 0), 0);
      } else if (effect.op === 'frost_field') {
        const fv = frostVictims(state, state.pieces[target], effect.bands);
        const near = effect.freezeNearest ? frostNearest(state, fv) : null;
        value = fv.reduce((t, v) => t + ((v.id === near ? 1 : v.percent / 100) * (3 + state.pieces[v.id].prog / 4)) * (v.id === near ? effect.freezeNearest! : 1), 0);
      } else if (effect.op === 'tide') {
        const p = state.pieces[target];
        value = phantomSpot(state, p, effect.reach) === null ? -Infinity : (captureChance(state, seat).get(target) ?? 0) * (p.prog + W.keep) * 1.2;
      } else if (effect.op === 'status' && effect.status === 'water_phantom') {
        const p = state.pieces[target];
        value = forcedBack(state, p, effect.amount ?? 6) === null ? -Infinity : (captureChance(state, seat).get(target) ?? 0) * (p.prog + W.keep) * 1.2;
      } else if (effect.op === 'status' && effect.breakShield) {
        const t = state.pieces[target], L = getMap(state.mapId).loopLength;
        value = isShielded(state, target) || t.prog < 1 ? -Infinity : W.deny * t.prog / L + W.danger * dangerFrom(state, seat, t) + t.prog / 4;
      } else if (effect.op === 'status' || effect.op === 'dispel') {
        value = state.pieces[target].prog / 4 + (effect.op === 'status' && STATUSES[effect.status]?.category === 'buff' ? saved() : 0);
      } else if (effect.op === 'cleanse') {
        value = 8;
      } else if (effect.op === 'sleep') {
        // điểm hữu dụng: tự cứu quân + kìm hãm quân đang dẫn đầu của đối thủ (tỉ lệ theo quãng đường đã đi)
        // chọn mục tiêu theo tiến độ (quân đang dẫn đầu) và mức nguy hiểm (số quân mình nằm trong tầm đá của nó); quân chưa ra hay đã vào chuồng thì vô ích
        const t = state.pieces[target];
        value = t.prog < 0 || t.prog >= getMap(state.mapId).loopLength ? -Infinity : saved() + t.prog / 4 + W.deny * t.prog / getMap(state.mapId).loopLength + W.danger * dangerFrom(state, seat, t);
      } else if (effect.op === 'move_by') {
        const piece = state.pieces[target];
        value = piece.prog - after.pieces[target].prog + piece.prog / 2 + saved();
      } else {
        value = saved();
      }
    }
    if (value >= bestValue) { bestValue = value; best = choice; }
  }
  return best === null ? null : make(best);
}

const RARITY_VALUE: Record<string, number> = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };

/** Chọn vật phẩm: dễ lấy món đầu; còn lại ưu tiên độ hiếm, tránh món đã có; túi đầy thì thay món kém nhất nếu món mới hơn rõ rệt. */
function chooseDraft(state: MatchState, level: BotLevel): Action {
  const d = state.draft!;
  const bag = state.inventory[d.seat];
  const full = bag.length >= ITEM_CONFIG.inventory.maxSlots;
  const value = (id: string) => RARITY_VALUE[ITEMS[id].rarity] - (bag.includes(id) ? 1.5 : 0);
  const pick = level === 'easy' ? d.choices[0] : d.choices.reduce((a, b) => (value(b) > value(a) ? b : a));
  if (!full) return { type: 'draft_pick', draftId: d.id, itemId: pick };
  const worst = bag.reduce((w, id, i) => (RARITY_VALUE[ITEMS[id].rarity] < RARITY_VALUE[ITEMS[bag[w]].rarity] ? i : w), 0);
  if (level !== 'easy' && value(pick) > RARITY_VALUE[ITEMS[bag[worst]].rarity] + 0.5) return { type: 'draft_pick', draftId: d.id, itemId: pick, replaceSlot: worst };
  return { type: 'draft_pick', draftId: d.id, itemId: null };
}

/** Song Mệnh: chọn kết quả cho nước đi tốt nhất (không mặc định chọn số lớn); dễ thì chọn tổng lớn hơn. */
function choosePickFate(state: MatchState, level: BotLevel): Action {
  const fate = state.turn.fate!;
  const seat = state.turn.seat;
  if (level === 'easy') return { type: 'pick_fate', index: sum(fate[1]) > sum(fate[0]) ? 1 : 0 };
  const lossOf = level === 'hard' ? expectedLoss : roughLoss;
  const scores = fate.map((_, index) => {
    const after = apply(state, { type: 'pick_fate', index }).state;
    return after.turn.seat === seat && after.turn.phase === 'MOVE' && after.turn.moves.length ? bestScore(after, seat, lossOf) : -1000;
  });
  return { type: 'pick_fate', index: scores[1] > scores[0] ? 1 : 0 };
}

/** Hành động của bot ở bất kỳ pha nào: kỹ năng, vật phẩm, tung, đi quân hoặc bỏ lượt. */
export function chooseAction(state: MatchState, level: BotLevel, rng: Rng): Action {
  if (state.draft) return chooseDraft(state, level);
  if (state.turn.fate) return choosePickFate(state, level);
  const ability = chooseAbility(state, level, rng);
  if (ability) return ability;
  if (state.turn.phase === 'ROLL') return { type: 'roll' };
  if (state.turn.moves.length === 0) return { type: 'pass' };
  return chooseMove(state, level, rng);
}
