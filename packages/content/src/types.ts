// Định dạng content pack. Gói này chỉ chứa dữ liệu + kiểu, không phụ thuộc gói nào khác.

export type Seat = 0 | 1 | 2 | 3;
export type RulePreset = 'chuan-viet' | 'nhanh';

/** Mọi biến thể luật đi qua RuleConfig — không rẽ nhánh theo chế độ trong mã. */
export interface RuleConfig {
  preset: RulePreset;
  dice: 1 | 2; // số viên xúc xắc
  mapId: string;
  spawnRolls: number[]; // 1 viên: số cho phép ra quân
  extraRolls: number[]; // 1 viên: số được thêm lượt (2 viên: ra đôi)
  spawnPairs: [number, number][]; // 2 viên: cặp ra quân được, ngoài việc ra đôi
  pairs: boolean; // hai quân cùng màu được đứng chung ô và không bị đá
  homeBySum: boolean; // 2 viên: vào chuồng và leo bậc chỉ bằng tổng
  openingBoostPct?: number; // % cơ hội lần tung đầu tiên của mỗi người (khi chưa có quân ra) được chỉnh thành mặt ra quân
  extraOnCapture: boolean; // đá được quân thì được tung thêm
  blocking: boolean; // luật chặn (không nhảy qua quân)
  exactHome: boolean; // lên chuồng đúng bậc n+1
  homeGate?: boolean; // cổng chuồng: phải dừng đúng ô trước cổng một lần mới vào được
  winMinStep: number; // bậc nhỏ nhất được tính khi thắng
  turnSeconds: number;
  maxMatchSeconds: number | null;
  /** trận kết thúc ngay khi có quân lên bậc chuồng cao nhất; chủ quân (hoặc đội của họ) thắng */
  endOnTopHome?: boolean;
  /** số quân mỗi ghế đứng sẵn ở ô ra quân lúc mở màn */
  startPieces?: number;
  stopOnFirstWinner: boolean;
  teams?: boolean; // 2v2: ghế đối diện là đồng đội
}

/** `safe`: ô an toàn dùng chung — không ai bị đá, không đặt bẫy hay tường chắn (vẫn có thể có hộp vật phẩm) */
export type TileType = 'normal' | 'spawn' | 'gate' | 'safe';

export interface TileDef {
  id: string;
  type: TileType;
  next: string[];
  pos: [number, number]; // toạ độ lưới để client dựng cảnh
  owner?: Seat; // chủ của ô xuất quân / cửa chuồng
}

export interface PlayerMapDef {
  spawnIndex: number; // chỉ số ô vòng của ô xuất quân (prog = 0)
  spawn: string;
  gate: string;
  home: string[]; // các bậc chuồng
  homePos: [number, number][];
  yardPos: [number, number][]; // 4 ô chuồng
}

export interface MapDef {
  id: string;
  name: string;
  size: number; // cạnh lưới
  tiles: TileDef[];
  players: Record<Seat, PlayerMapDef>;
  loopLength: number;
}

/** Áo khoác của ngựa cơ bản: chỉ đổi hình, không đổi luật. `color` tô vùng mask (thân áo + men đế). */
/** Đặt lớp nét mặt dùng chung lên sprite 512: điểm (px, py) rơi vào (x + px·scale, y + py·scale). */
export interface FaceFit { x: number; y: number; scale: number }

/** Màu áo: cũng là màu nhận diện người chơi nên không trùng trong một trận. */
export interface OutfitDef {
  id: string;
  name: string;
  color: string;
}

/** Các phần ghép nên con ngựa. Lớp chồng từ dưới lên: phụ kiện sau, thân, áo, đầu, phụ kiện trước. */
export interface WardrobeDef {
  body: string;
  /** nét mặt chỉ có phần mặt, mảng che mắt tô theo màu lông */
  emote: string;
  manes: { id: string; name: string; asset: string }[];
  coats: { id: string; name: string; color: string }[];
  /** `suggest`: màu áo được chọn sẵn khi bấm vào kiểu này, nếu chưa ai lấy */
  styles: { id: string; name: string; asset?: string; front?: string; back?: string; suggest?: string }[];
}

export interface ThemeDef {
  id: string;
  seats: { color: string; name: string; pattern: string; emblem: string; patternInk: string; coat: string }[];
  outfits: OutfitDef[];
  wardrobe: WardrobeDef;
  /** vị trí đầu ngựa, chung cho ngựa mặc định và ngựa ghép */
  baseFace: FaceFit;
  /** tên hiệu ứng (`presentation.fx`) → spritesheet; chưa có asset thì vẽ bằng code */
  fx: Record<string, string>;
  /** vai trò hiển thị → Asset ID */
  assets: Record<'board' | 'background' | 'dice' | 'piece' | 'captureVfx' | 'skillVfx' | 'shieldVfx' | 'skillIcons' | 'itemIcons' | 'itemIconsB' | 'statusIcons' | 'emotes' | 'emoteOverlay' | 'itemBox' | 'trap' | 'barrier' | 'homeGate' | 'tilePath' | 'tileSpawn' | 'tileGate' | 'tileHome' | 'yard' | 'centerEmblem' | 'cornerDecor' | 'logo' | 'icons' | 'emblems' | 'appIcon' | 'lobbyBackground' | 'welcomeBackground' | 'welcomeArt' | 'navIcons' | 'lobbyArt' | 'victoryArt' | 'cutinFrame' | 'itemTile' | 'rarityAtlas' | 'draftCardFrame' | 'itemPickupVfx' | 'itemRespawnVfx' | 'itemShadow' | 'hudAtlas' | 'hudGlowAtlas' | 'hudIconAtlas' | 'cutinBgAtlas' | 'cutinTitleAtlas' | 'cutinImpactAtlas' | 'tileSafe' | 'teamBadges' | 'modeIcons' | 'teamVictory' | 'wardrobeTabs', string>;
}

/**
 * Bản đồ (cảnh chơi) chọn khi tạo trận: chỉ là hình, đường đi và luật do `MapDef` quyết định.
 * Phần nào không khai thì dùng asset của theme gốc.
 */
export interface ArenaDef {
  id: string;
  name: string;
  assets: Partial<ThemeDef['assets']>;
  /** không có thì giữ cảnh mặc định */
  scene?: {
    /** ba lớp ảnh nền; `fore` nằm trước bàn */
    layers: { far: string; mid: string; fore: string };
    /** nâng lớp xa lên bao nhiêu % chiều cao để đường chân trời nằm trên bàn (mặc định 30) */
    lift?: number;
    /** như `lift` nhưng cho màn dọc, nơi thẻ người chơi che phần trên của tranh; bỏ trống thì dùng `lift` */
    liftPortrait?: number;
    hemisphere: { sky: string; ground: string; intensity: number };
    sun: { color: string; intensity: number };
    /** khung bàn đã có đuốc ở góc: không đặt thêm trụ */
    hideCorners?: boolean;
    /** model dây leo, hoa quanh tường (theo lưới 13, phóng cho bàn lớn); chưa có asset thì dựng cỏ đá bằng code */
    wallDecor?: string;
    /** hiệu ứng đuốc cho các node `flame_*` của model bàn: màu quầng, màu ánh sáng hắt, màu tàn lửa */
    torches?: { glow: string; light: string; ember: string };
    /** màu đốm sáng bay quanh bàn */
    motes?: string;
  };
  /** gói nhạc riêng của bản đồ (asset `audio.music_<bản đồ>` có hai bài `match` và `victory`); thiếu hoặc chưa giao thì dùng `audio.music` chung */
  music?: string;
}

export type SkillOp =
  | { op: 'modify_die'; amount: number }
  | { op: 'adjust_die'; max: number } // cộng hoặc trừ tối đa `max` vào một viên; kết quả luôn nằm trong 1–6, không đổi quyền xuất quân/thưởng
  | { op: 'reroll_die'; /** giữ kết quả cao hơn giữa lần cũ và lần mới */ keepBest?: boolean }
  | { op: 'shield'; turns: number; /** khiên phản chấn: kẻ đá quân được bảo vệ bị đẩy lùi chừng này ô, khiên chỉ chặn một lần */ counter?: number }
  | { op: 'move_by'; steps: number; range?: number } // `range`: chỉ nhắm quân cách một quân của mình tối đa chừng này ô
  | { op: 'place_trap'; back: number; onPass?: boolean; lifetimeRounds?: number; behind?: number; maxActive?: number } // `behind`: được đặt tại ô quân hoặc tối đa chừng này ô phía sau
  | { op: 'swap'; range: number } // chỉ đổi với quân đối thủ phía trước, cách tối đa `range` ô
  | { op: 'reverse'; /** lùi tối đa bấy nhiêu ô */ max?: number }
  | { op: 'sleep'; turns: number; repeatLock?: boolean } // `repeatLock`: không chọn lại đúng quân vừa bị chọn lần dùng trước
  | { op: 'choose_die' }
  | { op: 'status'; status: string; turns: number; amount?: number; /** nhắm được quân có khiên: khiên chặn hiệu ứng và mất */ breakShield?: boolean } // gắn trạng thái theo status_effects.json
  | { op: 'cleanse' } // chủ xóa hiệu ứng bất lợi trên quân mình
  | { op: 'dispel' }
  | { op: 'stride'; extra: number[]; capture?: boolean } // sau nước đi thường, quân được chọn tiến thêm; `capture`: ô đích đá được một quân nếu nước thường chưa đá
  | { op: 'dual_roll' } // tung hai kết quả độc lập, chọn một
  | { op: 'chain_lightning'; range: number; chainRange: number; knockback: number[]; /** chủ các quân trúng sét bị Câm lặng chừng này lượt */ silenceTurns?: number; /** % năng lượng hiện có của chủ quân trúng sét bị tiêu hao */ drainPercent?: number } // sét lan: mục tiêu đầu trong `range`, các mục tiêu sau trong `chainRange`
  | { op: 'root_zone'; size: number; range: number; turns: number; cost: number; maxActive: number; /** hút % năng lượng hiện có của quân đối thủ dừng trong vùng */ drainPercent?: number } // vùng rễ: đối thủ tốn `cost` điểm di chuyển cho mỗi ô
  | { op: 'quake'; range: number; knockback: number; shieldTurns: number } // đẩy lùi mọi đối thủ quanh quân mình, quân mình nhận khiên
  | { op: 'frost_field'; bands: { within: number; percent: number; drainPercent?: number }[]; turns: number; /** đối thủ gần nhất trong vùng đứng im chừng này lượt (thay vì bị làm chậm); các quân còn lại theo `bands` */ freezeNearest?: number } // chậm theo phần trăm, tùy khoảng cách phía trước
  | { op: 'tide'; range: number; knockback: number; turns: number; reach: number } // chọn đối thủ: đẩy lùi; chọn quân mình: Thủy Ảnh
  | { op: 'tune_die'; max: number } // chỉnh một viên ±1..max, dùng như số tung
  | { op: 'dragon_dash' } // lao tới đá một quân đối thủ trong phạm vi điểm xúc xắc gốc
  | { op: 'cooldown_reduce'; amount: number } // giảm hồi chiêu kỹ năng của người dùng
  | { op: 'extra_turn' } // được thêm một lượt tung sau lượt này
  | { op: 'status_area'; status: string; turns: number; amount?: number; radius: number } // gắn trạng thái lên quân được chọn và mọi quân đối thủ cách nó tối đa `radius` ô
  | { op: 'energy_steal'; /** % năng lượng hiện có của mục tiêu bị hút */ percent: number; /** hút từ mọi đối thủ thay vì một người */ all?: boolean }
  | { op: 'item_steal'; pick: 'random' | 'best' } // cướp một vật phẩm của chủ quân được chọn
  | { op: 'item_lock'; turns: number; all?: boolean } // khóa dùng vật phẩm trong `turns` lượt của đối thủ
  | { op: 'item_upgrade'; tiers: number; all?: boolean } // nâng độ hiếm vật phẩm trong túi
  | { op: 'item_duplicate'; maxRarity: ItemRarity; all?: boolean } // sao chép vật phẩm trong túi (không quá độ hiếm này)
  | { op: 'displacement_immunity'; turns: number; all?: boolean } // chống đẩy, đổi chỗ, bị kéo
  | { op: 'place_barrier'; width: number; lifetimeRounds: number } // chướng ngại: đối thủ không đi qua hay dừng được
  | { op: 'rewind_position'; turnsBack: number; all?: boolean } // quân quay về chỗ đứng ở đầu lượt `turnsBack` lượt trước
  | { op: 'cooldown_increase'; amount: number; all?: boolean }
  | { op: 'stasis'; turns: number; radius: number } // bất động và miễn nhiễm mọi tác động; `radius` > 0 cho cả quân mình quanh đó
  | { op: 'mark_target'; turns: number; bounty: number; all?: boolean } // ai đá quân bị đánh dấu nhận thêm năng lượng
  | { op: 'on_capture_reward'; turns: number; energy: number; all?: boolean } // lần đá kế tiếp của quân được chọn nhận thêm năng lượng
  | { op: 'force_deploy'; count: number; shieldTurns?: number } // đưa quân từ chuồng ra ô xuất quân, không cần tung 1/6
  | { op: 'split_move'; bonus: number } // chia số điểm thành hai nước đi cho hai quân
  | { op: 'reveal_inventory'; all?: boolean }
  | { op: 'reveal_traps'; radius?: number; disarm?: boolean }
  | { op: 'ignore_obstacles'; all?: boolean } // lượt này đi xuyên quân và chướng ngại
  | { op: 'random_effect'; choices: { op: 'energy_restore' | 'cooldown_reduce' | 'modify_die' | 'extra_turn'; amount?: number }[] }
  | { op: 'energy_restore'; amount: number }; // hồi năng lượng cho người dùng // xóa hiệu ứng có lợi trên quân đối thủ

/** Kỹ năng chủ động: nhiều nhất một lần mỗi lượt, hồi theo số lượt của chính mình. */
/** Event ID dùng chung với asset của Codex (tên frame trong atlas, tên clip trong gói âm thanh). */
export const ANNOUNCE_IDS = ['first_kick', 'double_kick', 'triple_kick', 'quadra_kick', 'penta_kick', 'hexa_kick', 'godlike', 'legendary',
  'revenge', 'shutdown', 'wipeout', 'dream_crusher', 'not_today', 'first_finish', 'victory'] as const;
export type AnnounceId = (typeof ANNOUNCE_IDS)[number];
const COMBO_IDS: AnnounceId[] = ['double_kick', 'triple_kick', 'quadra_kick', 'penta_kick', 'hexa_kick', 'godlike', 'legendary'];
/** Tên combo theo số quân đã đá trong lượt (từ 2; từ 8 trở đi giữ `legendary`). */
export const comboId = (streak: number): AnnounceId | null => (streak < 2 ? null : COMBO_IDS[Math.min(streak - 2, COMBO_IDS.length - 1)]);
export interface AnnouncerEventDef {
  /** màn diễn riêng của danh hiệu đặc biệt; combo không có */ fx?: AnnounceFx;
  title: string; color: string; priority: number; durationMs: number;
  particle: string; /** 0..1 */ shake: number; animation: 'punch' | 'slam' | 'cinematic'; confetti?: boolean;
}
export const ANNOUNCE_FX = ['metallic_impact', 'cross_slash', 'crown_shatter', 'void_explosion', 'flag_shatter', 'shield_expansion', 'speed_trail', 'royal_reveal'] as const;
export type AnnounceFx = (typeof ANNOUNCE_FX)[number];
export interface AnnouncerConfig {
  rules: { shutdownStreak: number; revengeTurns: number; dreamDistance: number };
  assets: { /** tiền tố ID gói lớp của từng danh hiệu: tiền tố + event id */ layers: string; banners: string; emblems: string; particles: string; voice: string; sfx: string };
  /** băng dùng vật phẩm: mỗi độ hiếm một màu và một gói lớp (tiền tố ID + độ hiếm), tiếng = tên độ hiếm */
  item: { layers: string; sfx: string; rarities: Record<ItemRarity, { color: string }> };
  events: Record<AnnounceId, AnnouncerEventDef>;
}

/** Một bậc nâng của kỹ năng nhân vật: áp dồn từ cấp 1 tới cấp hiện tại. */
export interface SkillLevelStep {
  /** dòng mô tả hiển thị khi lên cấp và trong hướng dẫn */
  text: string;
  /** ghi đè các trường của hiệu ứng đầu tiên (vd. `{ knockback: 7 }`) */
  set?: Record<string, unknown>;
  cooldownTurns?: number;
  energyCost?: number;
}
export interface SkillDef extends AbilityDef {
  activation: { phase: 'pre_roll' | 'post_roll'; cooldownTurns: number; energyCost: number; /** không dùng được trong lượt tung thưởng */ mainTurnOnly?: boolean };
  /** kỹ năng nhân vật mạnh lên theo cấp (bậc i áp khi đạt cấp i+1) */
  levels?: SkillLevelStep[];
}

/** Vật phẩm dùng một lần, nhiều nhất một cái mỗi lượt. */
export type ItemCategory = 'attack' | 'defense' | 'mobility' | 'control' | 'utility' | 'special';
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type ItemTag = 'dice' | 'move' | 'displacement' | 'cc' | 'debuff' | 'buff' | 'shield' | 'immunity' | 'aoe' | 'global' | 'trap' | 'barrier' | 'steal' | 'energy' | 'cooldown' | 'info' | 'inventory' | 'deploy' | 'capture_reward' | 'extra_turn' | 'random';
export type AiWhen = 'behind' | 'leading' | 'enemy_near_goal' | 'own_threatened' | 'early' | 'late';
export interface ItemDef extends AbilityDef { category: ItemCategory; rarity: ItemRarity; tags: ItemTag[]; /** năng lượng khi dùng; bỏ trống = theo độ hiếm (`energy.itemCost`) */ energyCost?: number; /** giá mua ở cửa hàng; bỏ trống = theo độ hiếm (`shop.price`) */ shopPrice?: number; /** số lần tối đa mỗi người dùng món này trong một trận */ usesPerMatch?: number }


/** Phần chung của kỹ năng và vật phẩm. */
export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  activation: { phase: 'pre_roll' | 'post_roll'; /** không dùng được trong lượt tung thưởng */ mainTurnOnly?: boolean };
  /** `swap`: chọn quân mình rồi quân đối thủ; `face`: chọn mặt cho từng viên xúc xắc */
  target: 'self' | 'own_piece' | 'enemy_piece' | 'swap' | 'face' | 'delta' | 'trap_spot' | 'stride' | 'chain' | 'zone' | 'dash' | 'any_piece';
  targetClass?: ('SELF' | 'ALLY' | 'ENEMY' | 'ALL_ALLIES' | 'ALL_ENEMIES' | 'BOARD')[];
  effects: SkillOp[];
  /** ngưỡng lợi ích để bot quyết định dùng */
  ai: {
    min: number;
    /** 0–100, mặc định 50: bot cân nhắc vật phẩm có ưu tiên cao trước */
    priority?: number;
    /** chỉ dùng khi thỏa ít nhất một tình huống; bỏ trống = mọi lúc */
    when?: AiWhen[];
  };
  presentation: { fx: string; /** hiệu ứng khi mục tiêu là quân mình */ fxAlly?: string; icon: string; fallback: string; /** khóa art `ui.skill_art` nếu khác phần sau `skill.` của id */ art?: string };
}

export interface CharacterDef {
  id: string;
  name: string;
  color: string; // màu nguyên tố, dùng khi chưa có chân dung
  skill: string;
  assets: { portrait: string; cutin: string; cutinPose: string };
}

/** Năng lượng kỹ năng (cấu hình ở balance_config.json). */
export interface EnergyConfig {
  max: number;
  start: number;
  perTurn: number; // hồi đầu mỗi lượt của chính mình
  gain: { spawn: number; capture: number[]; captured: number; leaderCapture: number; goal: number }; // thưởng khi xuất chuồng, đá quân (quân thứ 1, 2, 3… trong cùng lượt; hết bảng thì giữ mức cuối), đưa quân về đích; `leaderCapture` là thưởng thêm khi đá quân của người đang dẫn đầu
  leader: { home: number; distance: number; capture: number; captured: number; margin: number }; // điểm xác định người dẫn đầu (xem schema)
  itemCost: Record<string, number>; // năng lượng tiêu khi dùng vật phẩm, theo độ hiếm
  levels: { captures: number[]; capPerLevel: number }; // mốc tổng số quân đã đá để lên cấp 1, 2, 3…; mỗi cấp nâng trần `capPerLevel`
}
/** Quy tắc cân bằng chung của kỹ năng (balance_config.json). */
export interface SkillBalanceConfig {
  /** hồi chiêu ban đầu của mọi nhân vật, tính theo lượt chính của chủ */
  initialCooldown: number;
  /** loại ô được coi là ô an toàn: quân đứng đó miễn nhiễm kỹ năng tấn công (bản đồ hiện tại chưa có ô an toàn) */
  safeTileTypes: string[];
}
export interface BalanceConfig { energy: EnergyConfig; skills: SkillBalanceConfig }

/** Trạng thái hiệu ứng khai trong status_effects.json. */
export interface StatusDef {
  id: string;
  name: string;
  description: string;
  category: 'buff' | 'debuff';
  /** `piece`: gắn vào một quân; `seat`: gắn vào chủ của quân (quân chỉ là điểm neo) */
  scope: 'piece' | 'seat';
  /** `refresh`: lấy thời gian dài hơn; `add`: cộng `amount` tới `maxAmount`; `ignore`: bỏ qua nếu đã có */
  stacking: 'refresh' | 'add' | 'ignore';
  maxAmount?: number;
  /** khống chế cứng: chịu giảm dần (DR) và giới hạn số quân bị khống chế cùng lúc */
  hardCc: boolean;
  dispellable: boolean; // đối thủ xóa được (Dispel)
  cleansable: boolean; // chủ xóa được (Cleanse)
  /** khi hết hạn tự nhiên: gắn tiếp trạng thái này (vd miễn khống chế sau khi hết khống chế) */
  afterEnd?: { status: string; turns: number };
  tick: 'owner_turn_start' | 'owner_turn_end'; // mỗi mốc này của chủ quân, hạn giảm 1
  /** trạng thái khác đang có trên quân thì không áp được */
  blockedBy: string[];
}
export interface StatusRules {
  drWindowTurns: number; // sau một khống chế cứng, trong ngần này lượt (turnCount) chủ quân miễn nhiễm khống chế cứng khác
  maxHardCcPerSeat: number; // tối đa số quân của một ghế bị khống chế cứng cùng lúc
}

/** Cấu hình hệ vật phẩm công bằng (item_balance_config.json). Thứ tự độ hiếm: thường, khá, hiếm, sử thi, huyền thoại. */
export interface ItemBalanceConfig {
  enabled: boolean;
  spawn: { tileCount: number; symmetric: boolean; respawnRounds: number; pickupOnPass: boolean; pickupOnSkillMovement: boolean; pickupOnItemMovement: boolean };
  draft: { choiceCount: number; timeoutSeconds: number; allowDuplicates: boolean; allowReroll: boolean };
  shop: { enabled: boolean; maxBuysPerTurn: number; /** sau mỗi lần mua, số vòng phải chờ mới mua tiếp */ cooldownRounds: number; /** giá tăng thêm tỉ lệ này cho mỗi món đã mua trong trận */ priceStep: number; price: Record<string, number> };
  inventory: { maxSlots: number; maxDuplicateItems: number; maxLegendaryItems: number; maxActiveUsesPerTurn: number; maxReactiveUsesPerOpponentTurn: number };
  rarityWeights: Record<'rank1' | 'rank2' | 'rank3' | 'rank4', number[]>;
  weighting: { earlyStageProgress: number; earlyHighRarityMultiplier: number; heldValueThreshold: number; heldValueDampPerPoint: number; heldValueFloor: number; diversityMultiplier: number; supportMultiplierCap: number };
  catchUp: { enabled: boolean; lowGap: number; mediumGap: number; highGap: number; raritySlide: number[]; categoryBoost: number[]; boostedCategories: ItemCategory[] };
  pity: { enabled: boolean; bonusAfterTurns: number; guaranteedDraftAfterTurns: number; capturedThreshold: number; noSpawnThreshold: number; bonusPerPoint: number; maxPoints: number; compensationCooldownRounds: number; priorityMultiplier: number };
  antiSnowball: { enabled: boolean; leadGap: number; rareMultiplier: number; highRarityMultiplier: number };
  antiExploit: { enabled: boolean; trackProgressHistory: boolean; historyLength: number; maxDropAllowance: number; preventDuplicateClaims: boolean; preventReconnectReroll: boolean };
}

/** Kịch bản cut-in kỹ năng của một nhân vật (cinematics.json). */
export interface CinematicDef {
  title: string;
  element: 'wind' | 'earth' | 'cloud' | 'lightning' | 'wood' | 'ice' | 'water' | 'fire';
  colors: { primary: string; secondary: string; accent: string };
  background: 'vortex' | 'strata' | 'mist' | 'storm' | 'canopy' | 'frost' | 'current' | 'blaze';
  particles: 'swirl' | 'shard' | 'puff' | 'bolt' | 'leaf' | 'snow' | 'drop' | 'ember';
  speedLines: 'diagonal' | 'soft' | 'jagged' | 'reverse' | 'upward';
  timeline: [number, number, number, number, number];
  audio: { root: number; wave: 'sine' | 'triangle' | 'sawtooth' | 'square'; noise: 'air' | 'rumble' | 'crackle' | 'rustle' | 'water' | 'fire' };
  showDice: boolean;
}
