import sanDinhMap from '../packs/map.san-dinh.json';
import largeMap from '../packs/map.san-dinh-56.json';
import twoDice from '../packs/two-dice.json';
import itemPack from '../packs/items.json';
import characters from '../packs/characters.json';
import rulesets from '../packs/rulesets.json';
import sanDinhTheme from '../packs/theme.san-dinh.json';
import thaoNguyenArena from '../packs/arena.thao-nguyen.json';
import phoVietArena from '../packs/arena.pho-viet.json';
import xuanPhuQuyArena from '../packs/arena.xuan-phu-quy.json';
import skills from '../packs/skills.json';
import cinematics from '../packs/cinematics.json';
import balance from '../packs/balance_config.json';
import statusPack from '../packs/status_effects.json';
import itemBalance from '../packs/item_balance_config.json';
import announcerPack from '../packs/announcer.json';
import teamPack from '../packs/teams.json';
import type { CinematicDef, StatusDef, StatusRules, BalanceConfig, CharacterDef, ItemBalanceConfig, ItemDef, MapDef, OutfitDef, RuleConfig, RulePreset, SkillDef, ThemeDef, FaceFit, ArenaDef } from './types';

export * from './types';

export const DEFAULT_MAP_ID = 'san-dinh';
export const MAPS: Record<string, MapDef> = { 'san-dinh': sanDinhMap as unknown as MapDef, 'san-dinh-56': largeMap as unknown as MapDef };
export const RULE_PRESETS = rulesets as unknown as Record<RulePreset, RuleConfig>;
/** Luật của một chế độ: preset, cộng phần thay đổi khi chơi 2 xúc xắc. */
export const ruleConfig = (preset: RulePreset, dice: 1 | 2 = 1): RuleConfig =>
  dice === 2 ? { ...RULE_PRESETS[preset], ...(twoDice[preset] as Partial<RuleConfig>) } : RULE_PRESETS[preset];
export const THEMES: Record<string, ThemeDef> = { 'san-dinh': sanDinhTheme as ThemeDef };

/** Bản đồ chọn được khi tạo trận. Thêm bản đồ mới: một file `packs/arena.<id>.json` và một dòng ở đây. */
export const ARENAS: Record<string, ArenaDef> = Object.fromEntries(
  ([thaoNguyenArena, phoVietArena, xuanPhuQuyArena] as ArenaDef[]).map((a) => [a.id, a]),
);
export const DEFAULT_ARENA_ID = thaoNguyenArena.id;
/** id lạ hoặc thiếu (trận, phòng lưu từ bản cũ) thì dùng bản đồ mặc định */
export const arenaId = (id?: string): string => (id && Object.hasOwn(ARENAS, id) ? id : DEFAULT_ARENA_ID);

export const SKILLS = skills as unknown as Record<string, SkillDef>;
export const CINEMATICS = cinematics as unknown as Record<string, CinematicDef>;
export const CHARACTERS = characters as Record<string, CharacterDef>;

export const STATUSES = statusPack.statuses as unknown as Record<string, StatusDef>;
export const STATUS_RULES: StatusRules = statusPack.rules;
export const BALANCE = balance as BalanceConfig;
/** Danh tính đội 2v2 (dữ liệu, không hard-code trong luật). */
/** Một danh tính đội (Tứ Linh). `art`: bộ hình đã có (rồng/phượng); null = chưa có, dùng bộ hình mặc định của ô đội. */
export interface TeamDef { name: string; color: string; uiBackground: string; art: string | null; hint: string; emblem: string; emblemFrame: string; ring: string; ringFrame: string }
export const TEAM_ORDER = teamPack.order as readonly string[];
export const TEAMS = teamPack.teams as Record<string, TeamDef>;
export const PLAYER_SYMBOLS = teamPack.symbols as readonly string[];
export const PRESET_COLORS = teamPack.presetColors as readonly string[];
/** Asset ID của gói 2v2 (tùy chọn: thiếu thì giao diện dùng bản vẽ CSS). */
export const TEAM_ASSETS = teamPack.assets;
export const TEAM_EVENTS = teamPack.announcerEvents as readonly string[];
export const TEAM_ART_DEFAULTS = teamPack.artDefaults as readonly string[];
export const TEAM_TITLES = teamPack.announcerTitles as Record<string, string>;
export const PING_LABELS = teamPack.pingLabels as Record<string, string>;
export const PING_KINDS = teamPack.pings as readonly string[];
export const COLOR_RULES = teamPack.color;
/** Mặt bàn cờ để đo độ tương phản của màu quân: ô sáng và cỏ. */
export const BOARD_SURFACES = teamPack.surfaces as readonly string[];
export const ANNOUNCER = announcerPack as unknown as import('./types').AnnouncerConfig;
export const ENERGY = BALANCE.energy;

export const ITEMS = itemPack.items as unknown as Record<string, ItemDef>;
export const ITEM_CONFIG = itemBalance.itemSystem as unknown as ItemBalanceConfig;

/**
 * Con ngựa đã chọn được ghi thành một chuỗi `màuÁo.bờm.màuLông.kiểuÁo`.
 * Phần thiếu hoặc lạ lấy mục đầu danh sách; mã cũ `teal` / `teal:bare` vẫn đọc được.
 */
export interface OutfitParts { color: string; mane: string; coat: string; style: string }

export const outfitColorId = (id?: string): string | undefined => id?.split(/[.:]/)[0];

export function parseOutfit(theme: ThemeDef, id?: string): OutfitParts | undefined {
  const [color, mane, coat, style] = (id ?? '').replace(/:bare$/, '...none').split('.');
  if (!theme.outfits.some((o) => o.id === color)) return undefined;
  const pick = (list: { id: string }[], value?: string) => (list.some((x) => x.id === value) ? value! : list[0].id);
  const w = theme.wardrobe;
  return { color, mane: pick(w.manes, mane), coat: pick(w.coats, coat), style: pick(w.styles, style) };
}

export const formatOutfit = (p: OutfitParts): string => `${p.color}.${p.mane}.${p.coat}.${p.style}`;

/** Mã chuẩn và màu nhận diện của con ngựa đã chọn. Mã thiếu hoặc lạ → undefined (mặc định). */
export function findOutfit(theme: ThemeDef, id?: string): OutfitDef | undefined {
  const parts = parseOutfit(theme, id);
  if (!parts) return undefined;
  const base = theme.outfits.find((o) => o.id === parts.color)!;
  return { id: formatOutfit(parts), name: base.name, color: base.color };
}

/** `custom`: màu do người chơi tự chọn (#rrggbb), thay màu áo/ghế khi vẽ. Không liên quan tới đội. */
export interface SeatLook { color: string; name: string; ink: string; outfit?: string; custom?: boolean }

const inkFor = (hex: string): string => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140 ? '#3a2a00' : '#ffffff';
};
const HEX6 = /^#[0-9a-f]{6}$/i;

/**
 * Màu hiển thị của cả 4 ghế. Ghế đã chọn áo thì lấy màu áo; ghế còn lại giữ màu gốc,
 * màu gốc trùng họ với một áo đã chọn thì nhường và lấy màu gốc còn trống.
 */
export function seatLooks(theme: ThemeDef, picks: readonly { seat: number; outfit?: string; color?: string }[]): SeatLook[] {
  const looks: SeatLook[] = [];
  const taken = new Set<string>();
  for (const { seat, outfit: id } of picks) {
    const outfit = findOutfit(theme, id);
    const colorId = outfitColorId(outfit?.id);
    if (!outfit || !colorId || taken.has(colorId)) continue;
    taken.add(colorId);
    const n = parseInt(outfit.color.slice(1), 16);
    const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140;
    looks[seat] = { color: outfit.color, name: theme.outfits.find((o) => o.id === colorId)?.name ?? outfit.name, ink: light ? '#3a2a00' : '#ffffff', outfit: outfit.id };
  }
  const used = new Set<number>();
  const give = (seat: number, base: number) => {
    const t = theme.seats[base];
    if (looks[seat] || used.has(base) || taken.has(t.coat)) return;
    used.add(base);
    looks[seat] = { color: t.color, name: t.name, ink: t.patternInk };
  };
  // ghế đang chơi được giữ màu gốc trước, ghế trống lấy phần còn lại
  const order = [...new Set([...picks.map((p) => p.seat), 0, 1, 2, 3])];
  for (const seat of order) give(seat, seat);
  for (const seat of order) for (let base = 0; base < 4; base++) give(seat, base);
  // màu tự chọn thay màu hiển thị của ghế; không ảnh hưởng việc giữ chỗ màu gốc của người khác
  for (const { seat, color } of picks) {
    if (!color || !HEX6.test(color) || !looks[seat]) continue;
    looks[seat] = { ...looks[seat], color: color.toLowerCase(), ink: inkFor(color), custom: true };
  }
  return looks;
}

/** `emote`: bộ nét mặt riêng (tô theo màu lông); không có thì dùng lớp nét mặt chung của ngựa mặc định. */
export interface PieceSource { layers: { asset: string; color: string }[]; color: string; face: FaceFit; emote?: { asset: string; color: string } }

/**
 * Hình quân của một ghế, theo thứ tự ưu tiên: ngựa đã ghép trong tủ đồ, ngựa mặc định mang màu ghế.
 * Nơi vẽ dùng cái đầu tiên tải được. Nhân vật chỉ có chân dung, không đổi hình quân.
 */
export function pieceSources(theme: ThemeDef, look: SeatLook): PieceSource[] {
  const face = theme.baseFace;
  const fallback = { layers: [{ asset: theme.assets.piece, color: look.color }], color: look.color, face };
  const parts = parseOutfit(theme, look.outfit);
  if (!parts) return [fallback];
  const w = theme.wardrobe;
  const shirt = look.custom ? look.color : theme.outfits.find((o) => o.id === parts.color)!.color;
  const coat = w.coats.find((c) => c.id === parts.coat)!.color;
  const style = w.styles.find((x) => x.id === parts.style)!;
  const layers = [
    ...(style.back ? [{ asset: style.back, color: shirt }] : []),
    { asset: w.body, color: coat },
    ...(style.asset ? [{ asset: style.asset, color: shirt }] : []),
    { asset: w.manes.find((m) => m.id === parts.mane)!.asset, color: coat },
    ...(style.front ? [{ asset: style.front, color: shirt }] : []),
  ];
  return [{ layers, color: look.color, face, emote: { asset: w.emote, color: coat } }, fallback];
}

/** Dấu vân tay của dữ liệu ảnh hưởng tới luật (bản đồ; luật của trận đã nằm trong bản ghi). */
export function contentHash(mapId: string, characterIds: string[] = [], items = false): string {
  const map = MAPS[mapId];
  if (!map) throw new Error(`Unknown map ${mapId}`);
  const picked = [...new Set(characterIds)].sort().map((id) => [CHARACTERS[id], SKILLS[CHARACTERS[id]?.skill]]);
  // trận không nhân vật giữ nguyên dấu vân tay như trước khi có nhân vật
  const text = JSON.stringify(map) + (picked.length ? JSON.stringify(picked) : '') + (items ? JSON.stringify(itemPack) : '');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}
