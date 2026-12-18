import { getMap, tileIndex } from './map';
import { ITEMS, ITEM_CONFIG, STATUSES, type AbilityDef } from '@ccn/content';
import { abilityChoices, apply, itemOptions, movesFor, skillOption, targetFor, targetProg, victimsAt } from './rules';
import { isShielded } from './skills';
import type { Action, MatchState, MoveOption, Seat } from './types';
import type { Rng } from './rng';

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
    if (p.seat === seat || p.prog < 0 || p.prog >= L) continue;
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
      const cat = to >= L ? 3 : victimsAt(state, seat, to).length ? 2 : piece.prog === -1 ? 1 : 0;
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
const W = { home: 100, capture: 40, victim: 1, spawn: 40, lead: 0.3, step: 0.5, risk: 2, keep: 10, box: 15, deny: 24, homeBonus: 35, danger: 10 };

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
function expectedLoss(state: MatchState, seat: Seat): number {
  const chance = new Map<number, number>(); // pieceId → xác suất bị đá
  for (const s of state.seats) {
    if (!s.active || s.seat === seat || state.left.includes(s.seat) || state.ranking.includes(s.seat)) continue;
    const hits = new Map<number, number>();
    for (const { dice, p } of rolls(state.config.dice)) {
      const roll = { dice, natural: dice };
      const threatened = new Set<number>();
      for (const m of movesFor(state, s.seat, roll)) {
        const to = targetFor(state, state.pieces[m.pieceId], roll, m.die) as number;
        for (const victim of victimsAt(state, s.seat, to)) if (victim.seat === seat) threatened.add(victim.id);
      }
      for (const id of threatened) hits.set(id, (hits.get(id) ?? 0) + p);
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

type Loss = (s: MatchState, seat: Seat) => number;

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
    // nhặt được hộp; không quan tâm trong hộp có gì
    if (e.type === 'item_gained' && state.inventory[seat].length < ITEM_CONFIG.inventory.maxSlots) v += W.box;
  }
  if (res.events.some((e) => e.type === 'finished')) v += 10_000;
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
  for (const c of candidates) {
    if (level === 'easy' && rng() < 0.5) continue;
    const action = judge(state, level, c.def, c.choices, c.make);
    if (action) return action;
  }
  return null;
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
  if (effect.op === 'adjust_die') {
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

  if (effect.op === 'energy_restore') return (state.energy[seat] ?? 0) <= 60 ? make({}) : null;

  // có lựa chọn: lấy cái lợi nhất
  let best: Choice | null = null, bestValue = min;
  for (const choice of choices) {
    const target = choice.target as number;
    let value: number;
    if (effect.op === 'place_trap') {
      value = opponentThreats(state, seat, state.pieces[target].prog - (choice.target2 ?? 0)); // càng nhiều quân đang bám theo càng dễ dính
    } else {
      const after = apply(state, make(choice)).state;
      const saved = () => lossOf(state, seat) - lossOf(after, seat);
      if (effect.op === 'choose_die') {
        value = after.turn.seat === seat && after.turn.phase === 'MOVE' ? bestScore(after, seat, lossOf) : -Infinity;
      } else if (effect.op === 'swap') {
        const own = state.pieces[target], other = state.pieces[choice.target2!];
        value = after.pieces[own.id].prog - own.prog + (other.prog - after.pieces[other.id].prog) / 2 + saved();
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

/** Hành động của bot ở bất kỳ pha nào: kỹ năng, vật phẩm, tung, đi quân hoặc bỏ lượt. */
export function chooseAction(state: MatchState, level: BotLevel, rng: Rng): Action {
  if (state.draft) return chooseDraft(state, level);
  const ability = chooseAbility(state, level, rng);
  if (ability) return ability;
  if (state.turn.phase === 'ROLL') return { type: 'roll' };
  if (state.turn.moves.length === 0) return { type: 'pass' };
  return chooseMove(state, level, rng);
}
