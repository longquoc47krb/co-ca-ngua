import sanDinhMap from '../packs/map.san-dinh.json';
import itemPack from '../packs/items.json';
import characters from '../packs/characters.json';
import rulesets from '../packs/rulesets.json';
import sanDinhTheme from '../packs/theme.san-dinh.json';
import skills from '../packs/skills.json';
import type { CharacterDef, ItemDef, ItemRules, MapDef, RuleConfig, RulePreset, SkillDef, ThemeDef } from './types';

export * from './types';

export const DEFAULT_MAP_ID = 'san-dinh';
export const MAPS: Record<string, MapDef> = { 'san-dinh': sanDinhMap as unknown as MapDef };
export const RULE_PRESETS = rulesets as Record<RulePreset, RuleConfig>;
export const THEMES: Record<string, ThemeDef> = { 'san-dinh': sanDinhTheme as ThemeDef };

export const SKILLS = skills as unknown as Record<string, SkillDef>;
export const CHARACTERS = characters as Record<string, CharacterDef>;

export const ITEMS = itemPack.items as unknown as Record<string, ItemDef>;
export const ITEM_RULES: ItemRules = itemPack.rules;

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
