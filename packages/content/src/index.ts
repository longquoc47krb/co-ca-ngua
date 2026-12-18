import sanDinhMap from '../packs/map.san-dinh.json';
import largeMap from '../packs/map.san-dinh-56.json';
import twoDice from '../packs/two-dice.json';
import itemPack from '../packs/items.json';
import characters from '../packs/characters.json';
import rulesets from '../packs/rulesets.json';
import sanDinhTheme from '../packs/theme.san-dinh.json';
import skills from '../packs/skills.json';
import type { CharacterDef, ItemDef, ItemRules, MapDef, OutfitDef, RuleConfig, RulePreset, SkillDef, ThemeDef, FaceFit } from './types';

export * from './types';

export const DEFAULT_MAP_ID = 'san-dinh';
export const MAPS: Record<string, MapDef> = { 'san-dinh': sanDinhMap as unknown as MapDef, 'san-dinh-56': largeMap as unknown as MapDef };
export const RULE_PRESETS = rulesets as unknown as Record<RulePreset, RuleConfig>;
/** Luật của một chế độ: preset, cộng phần thay đổi khi chơi 2 xúc xắc. */
export const ruleConfig = (preset: RulePreset, dice: 1 | 2 = 1): RuleConfig =>
  dice === 2 ? { ...RULE_PRESETS[preset], ...(twoDice[preset] as Partial<RuleConfig>) } : RULE_PRESETS[preset];
export const THEMES: Record<string, ThemeDef> = { 'san-dinh': sanDinhTheme as ThemeDef };

export const SKILLS = skills as unknown as Record<string, SkillDef>;
export const CHARACTERS = characters as Record<string, CharacterDef>;

export const ITEMS = itemPack.items as unknown as Record<string, ItemDef>;
export const ITEM_RULES: ItemRules = itemPack.rules;

/** Mã thiếu hoặc lạ → undefined (mặc định). */
export const findOutfit = (theme: ThemeDef, id?: string): OutfitDef | undefined => theme.outfits.find((o) => o.id === id);

export interface SeatLook { color: string; name: string; ink: string; outfit?: string }

/**
 * Màu hiển thị của cả 4 ghế. Ghế đã chọn áo thì lấy màu áo; ghế còn lại giữ màu gốc,
 * màu gốc trùng họ với một áo đã chọn thì nhường và lấy màu gốc còn trống.
 */
export function seatLooks(theme: ThemeDef, picks: readonly { seat: number; outfit?: string }[]): SeatLook[] {
  const looks: SeatLook[] = [];
  const taken = new Set<string>();
  for (const { seat, outfit: id } of picks) {
    const outfit = findOutfit(theme, id);
    if (!outfit || taken.has(outfit.id)) continue;
    taken.add(outfit.id);
    const n = parseInt(outfit.color.slice(1), 16);
    const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140;
    looks[seat] = { color: outfit.color, name: outfit.name, ink: light ? '#3a2a00' : '#ffffff', outfit: outfit.id };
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
  return looks;
}

/**
 * Hình quân của một ghế, theo thứ tự ưu tiên: áo khoác đã chọn, ngựa mặc định mang màu ghế.
 * Nơi vẽ dùng cái đầu tiên tải được. Nhân vật chỉ có chân dung, không đổi hình quân.
 */
export function pieceSources(theme: ThemeDef, look: SeatLook): { asset: string; color: string; face: FaceFit }[] {
  const outfit = findOutfit(theme, look.outfit);
  return [...(outfit ? [{ asset: outfit.asset, color: look.color, face: outfit.face ?? { x: 0, y: 0, scale: 1 } }] : []), { asset: theme.assets.piece, color: look.color, face: theme.baseFace }];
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
