import sanDinhMap from '../packs/map.san-dinh.json';
import largeMap from '../packs/map.san-dinh-56.json';
import twoDice from '../packs/two-dice.json';
import itemPack from '../packs/items.json';
import characters from '../packs/characters.json';
import rulesets from '../packs/rulesets.json';
import sanDinhTheme from '../packs/theme.san-dinh.json';
import skills from '../packs/skills.json';
import type { CharacterDef, ItemDef, ItemRules, MapDef, OutfitDef, RuleConfig, RulePreset, SkillDef, ThemeDef } from './types';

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

/**
 * Hình quân của một ghế, theo thứ tự ưu tiên: sprite riêng của nhân vật, áo khoác đã chọn,
 * ngựa mặc định. Nơi vẽ dùng cái đầu tiên tải được.
 */
export function pieceSources(theme: ThemeDef, seat: number, characterId?: string, outfitId?: string): { asset: string; color: string }[] {
  const color = theme.seats[seat].color;
  const character = characterId ? CHARACTERS[characterId] : undefined;
  const outfit = findOutfit(theme, outfitId);
  return [
    ...(character ? [{ asset: character.assets.sprite, color }] : []),
    ...(outfit ? [{ asset: outfit.asset, color: outfit.color }] : []),
    { asset: theme.assets.piece, color },
  ];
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
