// Schema kiểm tra content pack. Chỉ dùng trong test/công cụ, không vào bundle game.
import { z } from 'zod';

const seat = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const point = z.tuple([z.number(), z.number()]);

export const ruleSchema = z.strictObject({
  preset: z.enum(['chuan-viet', 'nhanh']),
  teams: z.boolean().optional(),
  dice: z.union([z.literal(1), z.literal(2)]),
  mapId: z.string(),
  extraRolls: z.array(z.number().int().min(1).max(6)).min(1),
  spawnPairs: z.array(z.tuple([z.number().int().min(1).max(6), z.number().int().min(1).max(6)])),
  pairs: z.boolean(),
  homeBySum: z.boolean(),
  extraOnCapture: z.boolean(),
  openingBoostPct: z.number().int().min(0).max(100).optional(),
  spawnRolls: z.array(z.number().int().min(1).max(6)).min(1),
  blocking: z.boolean(),
  exactHome: z.boolean(),
  homeGate: z.boolean().optional(),
  winMinStep: z.number().int().min(1),
  turnSeconds: z.number().int().positive(),
  maxMatchSeconds: z.number().int().positive().nullable(),
  endOnTopHome: z.boolean().optional(),
  startPieces: z.number().int().min(0).max(4).optional(),
  stopOnFirstWinner: z.boolean(),
});

const player = z.strictObject({
  spawnIndex: z.number().int().min(0),
  spawn: z.string(),
  gate: z.string(),
  home: z.array(z.string()).min(1),
  homePos: z.array(point).min(1),
  yardPos: z.array(point).length(4),
});

export const mapSchema = z
  .strictObject({
    id: z.string(),
    name: z.string(),
    size: z.number().int().positive(),
    tiles: z.array(z.strictObject({ id: z.string(), type: z.enum(['normal', 'spawn', 'gate', 'safe']), next: z.array(z.string()), pos: point, owner: seat.optional() })),
    players: z.strictObject({ 0: player, 1: player, 2: player, 3: player }),
    loopLength: z.number().int().positive(),
  })
  .superRefine((m, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (m.tiles.length !== m.loopLength) fail('loopLength phải bằng số ô');
    for (const p of Object.values(m.players)) {
      if (m.tiles[p.spawnIndex]?.id !== p.spawn) fail(`spawnIndex không khớp ô ${p.spawn}`);
      if (m.tiles[(p.spawnIndex + m.loopLength - 1) % m.loopLength]?.id !== p.gate) fail(`cửa chuồng ${p.gate} phải ngay trước ô xuất quân`);
      if (p.home.length !== p.homePos.length) fail('home và homePos lệch số bậc');
    }
  });

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const assetId = z.string().regex(/^(board|piece|character|prop|ui|vfx|background|audio)(\.[a-z0-9_]+)+$/);

const partId = z.string().regex(/^[a-z0-9_]+$/).max(16);
const faceFit = z.strictObject({ x: z.number(), y: z.number(), scale: z.number().positive() });

export const themeSchema = z.strictObject({
  id: z.string(),
  seats: z.array(z.strictObject({ color: hex, name: z.string(), pattern: z.string(), emblem: z.string(), patternInk: hex, coat: z.string() })).length(4),
  outfits: z.array(z.strictObject({ id: z.string().regex(/^[a-z0-9_]+$/).max(32), name: z.string(), color: hex })),
  wardrobe: z.strictObject({
    body: assetId,
    emote: assetId,
    manes: z.array(z.strictObject({ id: partId, name: z.string(), asset: assetId })).min(1),
    coats: z.array(z.strictObject({ id: partId, name: z.string(), color: hex })).min(1),
    styles: z.array(z.strictObject({ id: partId, name: z.string(), asset: assetId.optional(), front: assetId.optional(), back: assetId.optional(), suggest: partId.optional() })).min(1),
  }),
  baseFace: faceFit,
  fx: z.record(z.string(), assetId),
  assets: z.strictObject({
    board: assetId, background: assetId, dice: assetId, piece: assetId, captureVfx: assetId, skillVfx: assetId, shieldVfx: assetId, skillIcons: assetId,
    itemIcons: assetId, itemIconsB: assetId, statusIcons: assetId, emotes: assetId, emoteOverlay: assetId, itemBox: assetId, trap: assetId, barrier: assetId, homeGate: assetId,
    tilePath: assetId, tileSpawn: assetId, tileGate: assetId, tileHome: assetId, yard: assetId, centerEmblem: assetId, cornerDecor: assetId,
    logo: assetId, icons: assetId, emblems: assetId, appIcon: assetId,
    lobbyBackground: assetId, welcomeBackground: assetId, welcomeArt: assetId, navIcons: assetId, lobbyArt: assetId, victoryArt: assetId, cutinFrame: assetId, itemTile: assetId, rarityAtlas: assetId, draftCardFrame: assetId, itemPickupVfx: assetId, itemRespawnVfx: assetId, itemShadow: assetId, hudAtlas: assetId, hudGlowAtlas: assetId, hudIconAtlas: assetId,
    cutinBgAtlas: assetId, cutinTitleAtlas: assetId, cutinImpactAtlas: assetId,
    tileSafe: assetId, teamBadges: assetId, modeIcons: assetId, teamVictory: assetId, wardrobeTabs: assetId,
  }),
});

export const arenaSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/).max(32),
  name: z.string(),
  music: assetId.optional(),
  assets: themeSchema.shape.assets.partial(),
  scene: z.strictObject({
    layers: z.strictObject({ far: assetId, mid: assetId, fore: assetId }),
    lift: z.number().min(0).max(50).optional(),
    liftPortrait: z.number().min(0).max(50).optional(),
    hemisphere: z.strictObject({ sky: hex, ground: hex, intensity: z.number().positive() }),
    sun: z.strictObject({ color: hex, intensity: z.number().positive() }),
    hideCorners: z.boolean().optional(),
    wallDecor: assetId.optional(),
    torches: z.object({ glow: z.string(), light: z.string(), ember: z.string() }).strict().optional(),
    motes: hex.optional(),
  }).optional(),
});

/** Nhãn cơ chế của vật phẩm: để luật/AI/UI nhận diện loại tác dụng thay vì dò theo `op`. */
export const ITEM_TAGS = ['dice', 'move', 'displacement', 'cc', 'debuff', 'buff', 'shield', 'immunity', 'aoe', 'global', 'trap', 'barrier', 'steal', 'energy', 'cooldown', 'info', 'inventory', 'deploy', 'capture_reward', 'extra_turn', 'random'] as const;
/** Tình huống bot nên dùng; có nhiều thì thỏa một là đủ. */
export const AI_WHEN = ['behind', 'leading', 'enemy_near_goal', 'own_threatened', 'early', 'late'] as const;

export const skillSchema = z.strictObject({
  id: z.string().regex(/^skill\.[a-z0-9_]+$/),
  name: z.string(),
  description: z.string(),
  activation: z.strictObject({ phase: z.enum(['pre_roll', 'post_roll']), cooldownTurns: z.number().int().min(1), energyCost: z.number().int().min(0).max(100), mainTurnOnly: z.boolean().optional() }),
  target: z.enum(['self', 'own_piece', 'enemy_piece', 'swap', 'face', 'delta', 'trap_spot', 'stride', 'chain', 'zone', 'dash', 'any_piece']),
  /** tùy chọn: khai báo rõ lớp mục tiêu 2v2 (SELF/ALLY/ENEMY/ALL_ALLIES/ALL_ENEMIES/BOARD); bỏ trống thì engine suy ra */
  targetClass: z.array(z.enum(['SELF', 'ALLY', 'ENEMY', 'ALL_ALLIES', 'ALL_ENEMIES', 'BOARD'])).optional(),
  effects: z.array(z.discriminatedUnion('op', [
    z.strictObject({ op: z.literal('modify_die'), amount: z.number().int().min(1).max(3) }),
    z.strictObject({ op: z.literal('adjust_die'), max: z.number().int().min(1).max(3) }),
    z.strictObject({ op: z.literal('reroll_die'), keepBest: z.boolean().optional() }),
    z.strictObject({ op: z.literal('shield'), turns: z.number().int().min(1), counter: z.number().int().min(1).max(6).optional() }),
    z.strictObject({ op: z.literal('move_by'), steps: z.number().int().max(-1), range: z.number().int().min(1).optional() }),
    z.strictObject({ op: z.literal('place_trap'), back: z.number().int().min(1), onPass: z.boolean().optional(), lifetimeRounds: z.number().int().min(1).optional(), behind: z.number().int().min(0).max(6).optional(), maxActive: z.number().int().min(1).optional() }),
    z.strictObject({ op: z.literal('swap'), range: z.number().int().min(1) }),
    z.strictObject({ op: z.literal('reverse'), max: z.number().int().min(1).max(6).optional() }),
    z.strictObject({ op: z.literal('sleep'), turns: z.number().int().min(1), repeatLock: z.boolean().optional() }),
    z.strictObject({ op: z.literal('choose_die') }),
    z.strictObject({ op: z.literal('status'), status: z.string(), turns: z.number().int().min(1), amount: z.number().int().min(1).optional(), breakShield: z.boolean().optional() }),
    z.strictObject({ op: z.literal('cleanse') }),
    z.strictObject({ op: z.literal('dispel') }),
    z.strictObject({ op: z.literal('stride'), extra: z.array(z.number().int().min(1).max(6)).min(1), capture: z.boolean().optional() }),
    z.strictObject({ op: z.literal('dual_roll') }),
    z.strictObject({ op: z.literal('chain_lightning'), range: z.number().int().min(1), chainRange: z.number().int().min(1), knockback: z.array(z.number().int().min(1).max(6)).min(1).max(4), silenceTurns: z.number().int().min(1).max(3).optional(), drainPercent: z.number().int().min(1).max(100).optional() }),
    z.strictObject({ op: z.literal('root_zone'), size: z.number().int().min(1).max(5), range: z.number().int().min(1), turns: z.number().int().min(1), cost: z.number().int().min(2).max(3), maxActive: z.number().int().min(1), drainPercent: z.number().int().min(1).max(100).optional() }),
    z.strictObject({ op: z.literal('quake'), range: z.number().int().min(1), knockback: z.number().int().min(1), shieldTurns: z.number().int().min(1) }),
    z.strictObject({ op: z.literal('frost_field'), bands: z.array(z.strictObject({ within: z.number().int().min(1), percent: z.number().int().min(1).max(99), drainPercent: z.number().int().min(1).max(100).optional() })).min(1), turns: z.number().int().min(1), freezeNearest: z.number().int().min(1).max(3).optional() }),
    z.strictObject({ op: z.literal('tide'), range: z.number().int().min(1), knockback: z.number().int().min(1), turns: z.number().int().min(1), reach: z.number().int().min(1) }),
    z.strictObject({ op: z.literal('tune_die'), max: z.number().int().min(1).max(3) }),
    z.strictObject({ op: z.literal('dragon_dash') }),
    z.strictObject({ op: z.literal('cooldown_reduce'), amount: z.number().int().min(1).max(6) }),
    z.strictObject({ op: z.literal('extra_turn') }),
    z.strictObject({ op: z.literal('status_area'), status: z.string(), turns: z.number().int().min(1), amount: z.number().int().min(1).optional(), radius: z.number().int().min(1).max(8) }),
    z.strictObject({ op: z.literal('energy_steal'), percent: z.number().int().min(1).max(100), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('item_steal'), pick: z.enum(['random', 'best']) }),
    z.strictObject({ op: z.literal('item_lock'), turns: z.number().int().min(1).max(3), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('item_upgrade'), tiers: z.number().int().min(1).max(4), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('item_duplicate'), maxRarity: z.enum(['common', 'uncommon', 'rare', 'epic', 'legendary']), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('displacement_immunity'), turns: z.number().int().min(1).max(6), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('place_barrier'), width: z.number().int().min(1).max(4), lifetimeRounds: z.number().int().min(1).max(6) }),
    z.strictObject({ op: z.literal('rewind_position'), turnsBack: z.number().int().min(1).max(2), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('cooldown_increase'), amount: z.number().int().min(1).max(6), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('stasis'), turns: z.number().int().min(1).max(4), radius: z.number().int().min(0).max(6) }),
    z.strictObject({ op: z.literal('mark_target'), turns: z.number().int().min(1).max(6), bounty: z.number().int().min(1).max(100), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('on_capture_reward'), turns: z.number().int().min(1).max(6), energy: z.number().int().min(1).max(100), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('force_deploy'), count: z.number().int().min(1).max(4), shieldTurns: z.number().int().min(1).optional() }),
    z.strictObject({ op: z.literal('split_move'), bonus: z.number().int().min(0).max(2) }),
    z.strictObject({ op: z.literal('reveal_inventory'), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('reveal_traps'), radius: z.number().int().min(1).optional(), disarm: z.boolean().optional() }),
    z.strictObject({ op: z.literal('ignore_obstacles'), all: z.boolean().optional() }),
    z.strictObject({ op: z.literal('random_effect'), choices: z.array(z.strictObject({ op: z.enum(['energy_restore', 'cooldown_reduce', 'modify_die', 'extra_turn']), amount: z.number().int().min(1).max(100).optional() })).min(2) }),
    z.strictObject({ op: z.literal('energy_restore'), amount: z.number().int().min(1).max(100) }),
  ])).min(1),
  ai: z.strictObject({
    min: z.number(),
    priority: z.number().int().min(0).max(100).optional(),
    when: z.array(z.enum(AI_WHEN)).min(1).optional(),
  }),
  presentation: z.strictObject({ fx: z.string(), fxAlly: z.string().optional(), icon: z.string(), fallback: z.string(), art: z.string().optional() }),
  levels: z.array(z.strictObject({ text: z.string().min(1), set: z.record(z.string(), z.unknown()).optional(), cooldownTurns: z.number().int().min(1).optional(), energyCost: z.number().int().min(0).max(100).optional() })).min(1).max(4).optional(),
});

export const itemSchema = skillSchema.extend({
  tags: z.array(z.enum(ITEM_TAGS)).min(1),
  energyCost: z.number().int().min(0).max(100).optional(),
  shopPrice: z.number().int().min(1).max(300).optional(),
  usesPerMatch: z.number().int().min(1).max(10).optional(),
  category: z.enum(['attack', 'defense', 'mobility', 'control', 'utility', 'special']),
  rarity: z.enum(['common', 'uncommon', 'rare', 'epic', 'legendary']),
  id: z.string().regex(/^item\.[a-z0-9_]+$/),
  activation: z.strictObject({ phase: z.enum(['pre_roll', 'post_roll']) }),
});


export const characterSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  color: z.string().regex(/^#[0-9a-f]{6}$/),
  skill: z.string(),
  assets: z.strictObject({ portrait: assetId, cutin: assetId, cutinPose: assetId }),
});

export const balanceSchema = z.strictObject({
  energy: z.strictObject({
    max: z.number().int().min(1),
    start: z.number().int().min(0),
    perTurn: z.number().int().min(0),
    gain: z.strictObject({ spawn: z.number().int().min(0), capture: z.array(z.number().int().min(0)).min(1), captured: z.number().int().min(0), leaderCapture: z.number().int().min(0), goal: z.number().int().min(0) }),
    /** điểm xác định người dẫn đầu: mỗi quân về đích, mỗi ô đã đi, mỗi quân đã đá (cộng), mỗi lần bị đá (trừ); phải hơn người nhì ít nhất `margin` điểm */
    leader: z.strictObject({ home: z.number().min(0), distance: z.number().min(0), capture: z.number().min(0), captured: z.number().min(0), margin: z.number().min(0) }),
    /** năng lượng tiêu khi dùng vật phẩm, theo độ hiếm (vật phẩm hồi năng lượng thì miễn) */
    itemCost: z.record(z.string(), z.number().int().min(0).max(100)),
    /** cấp độ theo tổng số quân đã đá trong trận; mỗi cấp nâng trần năng lượng và hồi đúng phần trần mới */
    levels: z.strictObject({ captures: z.array(z.number().int().min(1)).min(1), capPerLevel: z.number().int().min(1) }),
  }),
  skills: z.strictObject({ initialCooldown: z.number().int().min(0), safeTileTypes: z.array(z.string()) }),
});

export const statusSchema = z.strictObject({
  id: z.string().regex(/^[a-z_]+$/),
  name: z.string(),
  description: z.string(),
  category: z.enum(['buff', 'debuff']),
  scope: z.enum(['piece', 'seat']),
  stacking: z.enum(['refresh', 'add', 'ignore']),
  maxAmount: z.number().int().min(1).optional(),
  hardCc: z.boolean(),
  dispellable: z.boolean(),
  cleansable: z.boolean(),
  afterEnd: z.strictObject({ status: z.string(), turns: z.number().int().min(1) }).optional(),
  tick: z.enum(['owner_turn_start', 'owner_turn_end']),
  blockedBy: z.array(z.string()),
});
export const statusFileSchema = z.strictObject({
  rules: z.strictObject({ drWindowTurns: z.number().int().min(0), maxHardCcPerSeat: z.number().int().min(1) }),
  statuses: z.record(z.string(), statusSchema),
});

const n5 = z.array(z.number().min(0)).length(5).refine((a) => a.reduce((x, y) => x + y, 0) === 100, 'tổng phải bằng 100');
const cats = z.enum(['attack', 'defense', 'mobility', 'control', 'utility', 'special']);
export const itemBalanceSchema = z.strictObject({
  itemSystem: z.strictObject({
    enabled: z.boolean(),
    spawn: z.strictObject({ tileCount: z.number().int().min(4).max(16), symmetric: z.boolean(), respawnRounds: z.number().int().min(1), pickupOnPass: z.boolean(), pickupOnSkillMovement: z.boolean(), pickupOnItemMovement: z.boolean() }),
    draft: z.strictObject({ choiceCount: z.number().int().min(1).max(5), timeoutSeconds: z.number().int().min(3), allowDuplicates: z.boolean(), allowReroll: z.boolean() }),
    shop: z.strictObject({ enabled: z.boolean(), maxBuysPerTurn: z.number().int().min(1), cooldownRounds: z.number().int().min(1).max(10), priceStep: z.number().min(0).max(2), price: z.record(z.string(), z.number().int().min(1).max(300)) }),
    inventory: z.strictObject({ maxSlots: z.number().int().min(1).max(6), maxDuplicateItems: z.number().int().min(1), maxLegendaryItems: z.number().int().min(0), maxActiveUsesPerTurn: z.number().int().min(1), maxReactiveUsesPerOpponentTurn: z.number().int().min(0) }),
    rarityWeights: z.strictObject({ rank1: n5, rank2: n5, rank3: n5, rank4: n5 }),
    weighting: z.strictObject({ earlyStageProgress: z.number().min(0).max(100), earlyHighRarityMultiplier: z.number().min(0).max(1), heldValueThreshold: z.number().min(0), heldValueDampPerPoint: z.number().min(0).max(1), heldValueFloor: z.number().min(0).max(1), diversityMultiplier: z.number().min(0).max(1), supportMultiplierCap: z.number().min(1) }),
    catchUp: z.strictObject({ enabled: z.boolean(), lowGap: z.number().min(0), mediumGap: z.number().min(0), highGap: z.number().min(0), raritySlide: z.array(z.number().min(0).max(0.5)).length(4), categoryBoost: z.array(z.number().min(1)).length(4), boostedCategories: z.array(cats) }),
    pity: z.strictObject({ enabled: z.boolean(), bonusAfterTurns: z.number().int().min(1), guaranteedDraftAfterTurns: z.number().int().min(1), capturedThreshold: z.number().int().min(1), noSpawnThreshold: z.number().int().min(1), bonusPerPoint: z.number().min(0), maxPoints: z.number().int().min(1), compensationCooldownRounds: z.number().int().min(0), priorityMultiplier: z.number().min(1) }),
    antiSnowball: z.strictObject({ enabled: z.boolean(), leadGap: z.number().min(0), rareMultiplier: z.number().min(0).max(1), highRarityMultiplier: z.number().min(0).max(1) }),
    antiExploit: z.strictObject({ enabled: z.boolean(), trackProgressHistory: z.boolean(), historyLength: z.number().int().min(1), maxDropAllowance: z.number().min(0), preventDuplicateClaims: z.boolean(), preventReconnectReroll: z.boolean() }),
  }),
});

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
/** Kịch bản cut-in của từng nhân vật: màu, nền nguyên tố, hạt, đường tốc độ, mốc thời gian và âm thanh. */
export const cinematicSchema = z.strictObject({
  title: z.string(),
  element: z.enum(['wind', 'earth', 'cloud', 'lightning', 'wood', 'ice', 'water', 'fire']),
  colors: z.strictObject({ primary: color, secondary: color, accent: color }),
  background: z.enum(['vortex', 'strata', 'mist', 'storm', 'canopy', 'frost', 'current', 'blaze']),
  particles: z.enum(['swirl', 'shard', 'puff', 'bolt', 'leaf', 'snow', 'drop', 'ember']),
  speedLines: z.enum(['diagonal', 'soft', 'jagged', 'reverse', 'upward']),
  /** năm giai đoạn (ms): làm tối · lộ nhân vật và tên · tích năng lượng · tung chiêu · mờ dần */
  timeline: z.tuple([z.number().int().min(50), z.number().int().min(50), z.number().int().min(50), z.number().int().min(50), z.number().int().min(50)]),
  audio: z.strictObject({ root: z.number().min(60).max(2000), wave: z.enum(['sine', 'triangle', 'sawtooth', 'square']), noise: z.enum(['air', 'rumble', 'crackle', 'rustle', 'water', 'fire']) }),
  /** hiện xúc xắc xoay trong cảnh (Phong, Vân) */
  showDice: z.boolean(),
});
