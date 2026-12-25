// Item Engine: ô vật phẩm đối xứng, chấm tiến độ, trọng số theo hạng, catch-up, pity, anti-snowball, draft 1 trong N, túi đồ.
// Mọi quy tắc nằm ở item_balance_config.json và items.json; module này không biết tên vật phẩm cụ thể.
import { ITEMS, ITEM_CONFIG as CFG, type ItemCategory, type ItemDef, type ItemRarity } from '@ccn/content';
import { getMap } from './map';
import { randomInt } from './rng';
import type { Draft, GameEvent, ItemTile, MatchState, PityState, Seat } from './types';

export const RARITIES: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const RARITY_VALUE: Record<ItemRarity, number> = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };

/** Thứ hạng độ hiếm (1 = thường … 5 = huyền thoại). */
export const rarityRank = (r: ItemRarity): number => RARITY_VALUE[r];
/** Số nguyên ngẫu nhiên trong [0, n) từ RNG vật phẩm. */
export function lootInt(s: MatchState, n: number): number {
  const r = randomInt(s.loot, n);
  s.loot = r.state;
  return r.value;
}

// ---------- RNG riêng của vật phẩm ----------
/** Số thực trong [0, 1) từ RNG vật phẩm (bí mật như `loot`). */
function lootFloat(s: MatchState): number {
  const r = randomInt(s.loot, 1_000_000);
  s.loot = r.state;
  return r.value / 1_000_000;
}

// ---------- ô vật phẩm đối xứng ----------
/**
 * Vị trí các ô vật phẩm: chia đều mỗi đoạn vòng giữa hai ô xuất quân kế nhau thành `tileCount / số ghế + 1` phần.
 * Lấy theo cấu trúc bàn (spawnIndex của từng ghế), không dùng tọa độ cố định. Chỉ chọn ô thường: lệch tới ô thường kế tiếp nếu trúng ô khác.
 */
export function itemTileLayout(mapId: string, tileCount = CFG.spawn.tileCount): number[] {
  const map = getMap(mapId);
  const L = map.loopLength;
  const starts = Object.values(map.players).map((p) => p.spawnIndex).sort((a, b) => a - b);
  const per = Math.floor(tileCount / starts.length);
  const out: number[] = [];
  starts.forEach((start, i) => {
    const seg = ((starts[(i + 1) % starts.length] - start) + L) % L || L;
    for (let k = 1; k <= per; k++) {
      let tile = (start + Math.round((k * seg) / (per + 1))) % L;
      for (let guard = 0; guard < L && (!canHoldBox(map.tiles[tile].type) || out.includes(tile)); guard++) tile = (tile + 1) % L;
      out.push(tile);
    }
  });
  return out;
}

/** Bố cục có đối xứng không: xoay quanh bàn theo từng ghế (khi các ghế cách đều) thì tập ô vẫn y nguyên. */
const canHoldBox = (type: string) => type === 'normal' || type === 'safe';

export function isSymmetric(mapId: string, tiles: number[]): boolean {
  const map = getMap(mapId);
  const L = map.loopLength;
  const starts = Object.values(map.players).map((p) => p.spawnIndex).sort((a, b) => a - b);
  const set = new Set(tiles);
  // khoảng cách giữa các ghế phải đều, rồi xoay theo khoảng cách đó
  const gaps = starts.map((s, i) => ((starts[(i + 1) % starts.length] - s) + L) % L || L);
  if (new Set(gaps).size !== 1) return false;
  return tiles.every((t) => set.has((t + gaps[0]) % L));
}

export const initialItemTiles = (mapId: string): ItemTile[] => itemTileLayout(mapId).map((tile) => ({ tile, status: 'AVAILABLE' as const }));

/** Đầu mỗi vòng mới: ô đã hồi đủ số vòng thì sẵn sàng lại. */
export function respawnTiles(s: MatchState, events: GameEvent[]) {
  for (const t of s.itemTiles) {
    if (t.status === 'RESPAWNING' && (t.readyRound ?? 0) <= s.round) {
      t.status = 'AVAILABLE';
      delete t.readyRound;
      events.push({ type: 'item_tile_spawned', tile: t.tile });
    }
  }
}

// ---------- tiến độ ----------
const playing = (s: MatchState, seat: Seat) => s.seats[seat].active && !s.left.includes(seat);

/** Điểm một quân (0..1), theo đường đi của chính chủ nên so sánh được giữa các màu. Quân về đích luôn ≥ quân đang đi. */
function pieceProgress(s: MatchState, prog: number): number {
  const L = getMap(s.mapId).loopLength;
  if (prog < 0) return 0;
  if (prog < L) return 0.1 + 0.8 * (prog / (L - 1)); // 0.1 là phần thưởng xuất chuồng, tính một lần
  const homeSteps = getMap(s.mapId).players[0].home.length;
  return 0.9 + 0.1 * Math.min(1, (prog - L + 1) / homeSteps);
}

/** ProgressScore 0..100 = trung bình điểm của bốn quân (đã về đích + đang đi + đã xuất chuồng). */
export function playerProgress(s: MatchState, seat: Seat): number {
  const mine = s.pieces.filter((p) => p.seat === seat);
  return (100 * mine.reduce((a, p) => a + pieceProgress(s, p.prog), 0)) / mine.length;
}

/** Tiến độ dùng để tính hỗ trợ: không thấp hơn mức cao gần đây trừ phần cho phép, để tụt hạng cố ý không được lợi. */
export function effectiveProgress(s: MatchState, seat: Seat): number {
  const now = playerProgress(s, seat);
  if (!CFG.antiExploit.enabled || !CFG.antiExploit.trackProgressHistory) return now;
  const high = Math.max(0, ...(s.progressHistory[seat] ?? []));
  return Math.max(now, high - CFG.antiExploit.maxDropAllowance);
}

const seatsInPlay = (s: MatchState) => s.seats.filter((x) => playing(s, x.seat) && !s.ranking.includes(x.seat)).map((x) => x.seat);

export type CatchUpLevel = 0 | 1 | 2 | 3;
export function catchUpLevel(gap: number): CatchUpLevel {
  const c = CFG.catchUp;
  return gap > c.highGap ? 3 : gap > c.mediumGap ? 2 : gap > c.lowGap ? 1 : 0;
}

export interface Standing { rank: number; players: number; progress: number; leader: number; second: number; gap: number; level: CatchUpLevel }
export function standing(s: MatchState, seat: Seat): Standing {
  const seats = seatsInPlay(s);
  const prog = new Map(seats.map((x) => [x, effectiveProgress(s, x)]));
  const mine = prog.get(seat) ?? effectiveProgress(s, seat);
  const others = seats.filter((x) => x !== seat).map((x) => prog.get(x) as number);
  const leader = Math.max(mine, ...others);
  const second = others.length ? Math.max(...others) : mine;
  const rank = 1 + others.filter((p) => p > mine).length;
  const gap = leader - mine;
  return { rank, players: Math.max(seats.length, 1), progress: mine, leader, second, gap, level: CFG.catchUp.enabled ? catchUpLevel(gap) : 0 };
}

// ---------- trọng số ----------
/** Xác suất độ hiếm theo hạng, nội suy cho trận 2–3 người: hạng 1 → hàng rank1, hạng cuối → hàng rank4. */
export function rarityProbabilities(rank: number, players: number): number[] {
  const rows = [CFG.rarityWeights.rank1, CFG.rarityWeights.rank2, CFG.rarityWeights.rank3, CFG.rarityWeights.rank4];
  const t = players <= 1 ? 0 : (rank - 1) / (players - 1);
  const pos = t * 3;
  const i = Math.min(2, Math.floor(pos));
  const f = pos - i;
  return rows[i].map((v, k) => (v * (1 - f) + rows[i + 1][k] * f) / 100);
}

const owned = (s: MatchState, seat: Seat) => (s.inventory[seat] ?? []).filter((id) => ITEMS[id]);
export const inventoryValue = (s: MatchState, seat: Seat) => owned(s, seat).reduce((a, id) => a + RARITY_VALUE[ITEMS[id].rarity], 0);

/** Vật phẩm mà ghế này còn được nhận: chưa chạm giới hạn trùng/huyền thoại, dùng được trong luật hiện tại. */
export function eligibleItems(s: MatchState, seat: Seat, rarities?: ItemRarity[]): ItemDef[] {
  const bag = owned(s, seat);
  const count = (id: string) => bag.filter((x) => x === id).length;
  const legendary = bag.filter((id) => ITEMS[id].rarity === 'legendary').length;
  return Object.values(ITEMS).filter((it) =>
    (!rarities || rarities.includes(it.rarity)) &&
    count(it.id) < CFG.inventory.maxDuplicateItems &&
    !(it.rarity === 'legendary' && legendary >= CFG.inventory.maxLegendaryItems) &&
    usableInRules(it, s));
}
/** Vật phẩm dùng được ở luật của trận này (chưa có vật phẩm nào bị loại; chỗ này để chặn khi luật đổi). */
const usableInRules = (_it: ItemDef, _s: MatchState) => true;

/** Cửa hàng: mua bằng năng lượng, chỉ ở lượt của mình, giá riêng của món hoặc theo độ hiếm. */
export const shopPrice = (it: ItemDef) => it.shopPrice ?? CFG.shop.price[it.rarity] ?? 0;
/** Số món ghế này đã mua ở cửa hàng trong trận. */
export const shopCount = (s: Pick<MatchState, "shop">, seat: Seat) => s.shop?.[seat]?.count ?? 0;
/** Số vòng còn phải chờ trước khi được mua tiếp (0 = mua được). */
export const shopWait = (s: Pick<MatchState, "shop" | "round">, seat: Seat) => { const l = s.shop?.[seat]; return l ? Math.max(0, l.last + CFG.shop.cooldownRounds - s.round) : 0; };
/** Giá thật ghế này phải trả: giá niêm yết tăng `priceStep` cho mỗi món đã mua. */
export const shopPriceFor = (s: Pick<MatchState, "shop">, seat: Seat, it: ItemDef) => Math.round(shopPrice(it) * (1 + CFG.shop.priceStep * shopCount(s, seat)));
export const shopCatalog = (): ItemDef[] => Object.values(ITEMS).sort((a, b) => shopPrice(a) - shopPrice(b) || a.id.localeCompare(b.id));
export function canBuy(s: MatchState, seat: Seat, itemId: string): { ok: boolean; reason?: string } {
  const it = ITEMS[itemId];
  if (!it) return { ok: false, reason: 'Vật phẩm không có' };
  if (!s.itemsOn || !CFG.shop.enabled) return { ok: false, reason: 'Trận không có cửa hàng' };
  if (s.draft) return { ok: false, reason: 'Đang chọn vật phẩm' };
  if (s.turn.seat !== seat) return { ok: false, reason: 'Chưa tới lượt' };
  if ((s.turn.buys ?? 0) >= CFG.shop.maxBuysPerTurn) return { ok: false, reason: 'Đã mua ở lượt này' };
  if (shopWait(s, seat) > 0) return { ok: false, reason: `Chờ ${shopWait(s, seat)} vòng nữa` };
  if (inventoryFull(s, seat)) return { ok: false, reason: 'Túi đã đầy' };
  if (!eligibleItems(s, seat).some((x) => x.id === itemId)) return { ok: false, reason: 'Túi đã đạt giới hạn món này' };
  if ((s.energy[seat] ?? 0) < shopPriceFor(s, seat, it)) return { ok: false, reason: 'Không đủ năng lượng' };
  return { ok: true };
}

interface Context { st: Standing; pity: PityState; bag: string[] }

/** Xác suất cuối cùng của từng độ hiếm sau khi áp catch-up, anti-snowball, giai đoạn và giá trị túi. Tổng = 1. */
function finalRarityProbs(s: MatchState, seat: Seat, ctx: Context, allowed: ItemRarity[]): number[] {
  const W = CFG.weighting;
  const p = rarityProbabilities(ctx.st.rank, ctx.st.players);
  // catch-up: dời một phần xác suất từ thường sang khá và hiếm, không tự cấp vật phẩm mạnh nhất
  const slide = CFG.catchUp.enabled ? CFG.catchUp.raritySlide[ctx.st.level] : 0;
  const moved = Math.min(slide, p[0]);
  p[0] -= moved; p[1] += moved / 2; p[2] += moved / 2;
  // pity: điểm tích lũy làm tăng nhẹ xác suất hiếm trở lên, có trần
  const pityMult = Math.min(W.supportMultiplierCap, 1 + (CFG.pity.enabled ? ctx.pity.points * CFG.pity.bonusPerPoint : 0));
  for (const k of [2, 3, 4]) p[k] *= pityMult;
  // anti-snowball: người dẫn đầu xa bị giảm xác suất vật phẩm mạnh, không đụng vật phẩm đã có
  if (CFG.antiSnowball.enabled && ctx.st.rank === 1 && ctx.st.players > 1 && ctx.st.progress - ctx.st.second >= CFG.antiSnowball.leadGap) {
    p[2] *= CFG.antiSnowball.rareMultiplier; p[3] *= CFG.antiSnowball.highRarityMultiplier; p[4] *= CFG.antiSnowball.highRarityMultiplier;
  }
  // đầu trận: chưa ai có tiến độ thì hạn chế vật phẩm sử thi/huyền thoại
  if (ctx.st.leader < W.earlyStageProgress) { p[3] *= W.earlyHighRarityMultiplier; p[4] *= W.earlyHighRarityMultiplier; }
  // giá trị đang giữ càng lớn càng ít vật phẩm mạnh mới
  const excess = Math.max(0, inventoryValue(s, seat) - W.heldValueThreshold);
  const damp = Math.max(W.heldValueFloor, 1 - excess * W.heldValueDampPerPoint);
  for (const k of [2, 3, 4]) p[k] *= damp;
  // chỉ giữ độ hiếm đang có vật phẩm hợp lệ, rồi chuẩn hóa lại
  const out = p.map((v, k) => (allowed.includes(RARITIES[k]) ? v : 0));
  const total = out.reduce((a, b) => a + b, 0);
  return total > 0 ? out.map((v) => v / total) : out;
}

/** Nhân thêm theo nhóm: catch-up (phòng thủ, cơ động), và ưu tiên của Pity. Tổng hệ số bị chặn bởi supportMultiplierCap. */
function categoryMultiplier(ctx: Context, category: ItemCategory): number {
  let m = 1;
  if (CFG.catchUp.enabled && CFG.catchUp.boostedCategories.includes(category)) m *= CFG.catchUp.categoryBoost[ctx.st.level];
  if (CFG.pity.enabled) {
    if (category === 'defense' && ctx.pity.capturedStreak >= CFG.pity.capturedThreshold) m *= CFG.pity.priorityMultiplier;
    // Chưa có vật phẩm riêng hỗ trợ xuất chuồng: ưu tiên nhóm di chuyển (xem ITEM_BALANCE.md)
    if (category === 'mobility' && ctx.pity.turnsWithoutSpawn >= CFG.pity.noSpawnThreshold) m *= CFG.pity.priorityMultiplier;
  }
  return Math.min(CFG.weighting.supportMultiplierCap, m);
}

/** Bốc `count` vật phẩm khác nhau, ưu tiên đa dạng nhóm. */
export function drawChoices(s: MatchState, seat: Seat, rarities?: ItemRarity[]): string[] {
  const pool = eligibleItems(s, seat, rarities);
  const ctx: Context = { st: standing(s, seat), pity: pityOf(s, seat), bag: owned(s, seat) };
  const picked: ItemDef[] = [];
  while (picked.length < CFG.draft.choiceCount && pool.length > picked.length) {
    const left = pool.filter((it) => !picked.includes(it));
    const allowed = RARITIES.filter((r) => left.some((it) => it.rarity === r));
    const probs = finalRarityProbs(s, seat, ctx, allowed);
    const weights = left.map((it) => {
      const sameRarity = left.filter((x) => x.rarity === it.rarity).length;
      const diversity = picked.some((x) => x.category === it.category) ? CFG.weighting.diversityMultiplier : 1;
      return (probs[RARITIES.indexOf(it.rarity)] / sameRarity) * categoryMultiplier(ctx, it.category) * diversity;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = lootFloat(s) * total;
    let idx = weights.findIndex((w) => (r -= w) < 0);
    if (idx < 0) idx = left.length - 1;
    picked.push(left[idx]);
  }
  return picked.map((it) => it.id);
}

// ---------- Pity ----------
export const emptyPity = (): PityState => ({ turnsWithoutItem: 0, capturedStreak: 0, turnsWithoutSpawn: 0, points: 0, lastCompensationRound: -99, capturedSince: false });
const pityOf = (s: MatchState, seat: Seat): PityState => (s.pity[seat] ??= emptyPity());

const cooldownOk = (s: MatchState, seat: Seat) => s.round - pityOf(s, seat).lastCompensationRound >= CFG.pity.compensationCooldownRounds;

/** Ghi nhận một lần bị đá (để tính chuỗi bị đá liên tiếp). */
export function noteCaptured(s: MatchState, seat: Seat) { pityOf(s, seat).capturedSince = true; }

/** Cuối một lượt cá nhân hoàn chỉnh (lượt thêm không tính): cập nhật bộ đếm Pity và lịch sử tiến độ. */
export function endPersonalTurn(s: MatchState, seat: Seat, events: GameEvent[]) {
  if (!s.itemsOn) return;
  const pity = pityOf(s, seat);
  if (s.turn.pickups === 0) {
    pity.turnsWithoutItem += 1;
    if (CFG.pity.enabled && pity.turnsWithoutItem >= CFG.pity.bonusAfterTurns && pity.points < CFG.pity.maxPoints && cooldownOk(s, seat)) {
      pity.points += 1;
      events.push({ type: 'pity_reward', seat, kind: 'bonus' });
    }
  } else pity.turnsWithoutItem = 0;
  pity.capturedStreak = pity.capturedSince ? pity.capturedStreak + 1 : 0;
  pity.capturedSince = false;
  const active = s.pieces.some((p) => p.seat === seat && p.prog >= 0);
  pity.turnsWithoutSpawn = active ? 0 : pity.turnsWithoutSpawn + 1;
  if (CFG.antiExploit.enabled && CFG.antiExploit.trackProgressHistory) {
    const h = (s.progressHistory[seat] ??= []);
    h.push(Math.round(playerProgress(s, seat) * 10) / 10);
    if (h.length > CFG.antiExploit.historyLength) h.shift();
  }
}

/** Đầu lượt cá nhân: đủ điều kiện thì mở draft hỗ trợ Common/Uncommon (một lần, có cooldown, chỉ khi túi chưa đầy). */
export function maybePityDraft(s: MatchState, seat: Seat, events: GameEvent[]) {
  if (!s.itemsOn || !CFG.pity.enabled || s.draft) return;
  const pity = pityOf(s, seat);
  if (pity.turnsWithoutItem < CFG.pity.guaranteedDraftAfterTurns || !cooldownOk(s, seat)) return;
  if ((s.inventory[seat] ?? []).length >= CFG.inventory.maxSlots) return;
  if (!createDraft(s, seat, 'pity', null, null, events)) return;
  pity.turnsWithoutItem = 0;
  pity.points = 0;
  pity.lastCompensationRound = s.round;
  events.push({ type: 'pity_reward', seat, kind: 'draft' });
}

// ---------- ô, draft, túi đồ ----------
/** Quân của `seat` vừa dừng bằng xúc xắc ở `tile`: nhận ô nếu còn sẵn. Không giới hạn số lần nhận mỗi lượt (lượt thưởng, viên xúc xắc thứ hai vẫn nhặt được). */
export function claimTile(s: MatchState, seat: Seat, tile: number, resume: { die?: number } | null, events: GameEvent[]): boolean {
  if (!s.itemsOn || s.draft) return false;
  const t = s.itemTiles.find((x) => x.tile === tile);
  if (!t || t.status !== 'AVAILABLE') return false;
  t.status = 'CLAIMED';
  s.turn.pickups += 1;
  events.push({ type: 'item_tile_claimed', seat, tile });
  if (!createDraft(s, seat, 'pickup', tile, resume, events)) {
    // không còn gì hợp lệ để chọn: ô vẫn hồi như bình thường
    finishTile(s, t, events);
    return false;
  }
  return true;
}

/** Ô vật phẩm vừa được nhận chuyển sang một ô thường ngẫu nhiên khác trong cùng đoạn vòng (giữ nguyên số ô mỗi đội). */
function relocateTile(s: MatchState, t: ItemTile, events: GameEvent[]) {
  const map = getMap(s.mapId);
  const L = map.loopLength;
  const starts = Object.values(map.players).map((p) => p.spawnIndex).sort((x, y) => x - y);
  // đoạn vòng chứa ô này: (start_i, start_{i+1}) theo chiều tăng
  const i = starts.reduce((best, st, k) => (((t.tile - st + L) % L) < ((t.tile - starts[best] + L) % L) ? k : best), 0);
  const start = starts[i];
  const seg = ((starts[(i + 1) % starts.length] - start) + L) % L || L;
  const taken = new Set(s.itemTiles.filter((x) => x !== t).map((x) => x.tile));
  const options: number[] = [];
  for (let k = 1; k < seg; k++) {
    const tile = (start + k) % L;
    if (tile !== t.tile && canHoldBox(map.tiles[tile].type) && !taken.has(tile)) options.push(tile);
  }
  if (!options.length) return;
  const r = randomInt(s.loot, options.length);
  s.loot = r.state;
  const from = t.tile;
  t.tile = options[r.value];
  events.push({ type: 'item_tile_moved', from, to: t.tile });
}

function finishTile(s: MatchState, t: ItemTile, events: GameEvent[]) {
  relocateTile(s, t, events);
  t.status = 'RESPAWNING';
  t.readyRound = s.round + CFG.spawn.respawnRounds;
  events.push({ type: 'item_tile_respawning', tile: t.tile, readyRound: t.readyRound });
}

function createDraft(s: MatchState, seat: Seat, source: Draft['source'], tile: number | null, resume: Draft['resume'], events: GameEvent[]): boolean {
  const choices = drawChoices(s, seat, source === 'pity' ? ['common', 'uncommon'] : undefined);
  if (!choices.length) return false;
  s.draftSeq += 1;
  s.draft = { id: `d${s.draftSeq}`, seat, source, tile, choices, autoPick: choices[0], seconds: CFG.draft.timeoutSeconds, resume };
  events.push({ type: 'item_draft_created', seat, draftId: s.draft.id, source, choices: [...choices] });
  return true;
}

export const inventoryFull = (s: MatchState, seat: Seat) => (s.inventory[seat] ?? []).length >= CFG.inventory.maxSlots;

/** Các cách chọn hợp lệ của draft đang chờ. */
export function draftChoices(s: MatchState): { itemId: string | null; replaceSlot?: number }[] {
  const d = s.draft;
  if (!d) return [];
  if (!inventoryFull(s, d.seat)) return d.choices.map((itemId) => ({ itemId }));
  const bag = s.inventory[d.seat];
  return [...d.choices.flatMap((itemId) => bag.map((_, replaceSlot) => ({ itemId, replaceSlot }))), { itemId: null }];
}

export function draftPickAllowed(s: MatchState, draftId: string, itemId: string | null, replaceSlot: number | undefined): boolean {
  const d = s.draft;
  if (!d || d.id !== draftId) return false; // mã đã dùng hoặc không đúng: yêu cầu trùng bị từ chối
  if (itemId !== null && !d.choices.includes(itemId)) return false;
  const full = inventoryFull(s, d.seat);
  if (itemId === null) return full;
  if (!full) return replaceSlot === undefined;
  return replaceSlot !== undefined && Number.isInteger(replaceSlot) && replaceSlot >= 0 && replaceSlot < s.inventory[d.seat].length;
}

/** Chốt draft: nhận, thay hoặc bỏ qua. Trả về phần cần tiếp tục của lượt (nếu có). */
export function resolveDraft(s: MatchState, itemId: string | null, replaceSlot: number | undefined, timedOut: boolean, events: GameEvent[]): Draft['resume'] {
  const d = s.draft!;
  const bag = s.inventory[d.seat];
  if (timedOut) events.push({ type: 'item_draft_timeout', seat: d.seat, draftId: d.id });
  let replaced: string | null | undefined;
  if (itemId !== null) {
    if (replaceSlot !== undefined) {
      replaced = bag[replaceSlot];
      bag[replaceSlot] = itemId;
      events.push({ type: 'item_replaced', seat: d.seat, slot: replaceSlot, oldItemId: replaced, newItemId: itemId });
    } else bag.push(itemId);
    events.push({ type: 'item_gained', seat: d.seat, itemId, tile: d.tile ?? -1 });
  } else events.push({ type: 'item_discarded', seat: d.seat, itemId: d.autoPick });
  events.push({ type: 'item_draft_selected', seat: d.seat, draftId: d.id, itemId, replaced });
  if (d.tile !== null) {
    const t = s.itemTiles.find((x) => x.tile === d.tile);
    if (t) finishTile(s, t, events);
  }
  const resume = d.resume;
  s.draft = null;
  return resume;
}
