import sanDinhMap from '../packs/map.san-dinh.json';
import rulesets from '../packs/rulesets.json';
import sanDinhTheme from '../packs/theme.san-dinh.json';
import type { MapDef, RuleConfig, RulePreset, ThemeDef } from './types';

export * from './types';

export const DEFAULT_MAP_ID = 'san-dinh';
export const MAPS: Record<string, MapDef> = { 'san-dinh': sanDinhMap as unknown as MapDef };
export const RULE_PRESETS = rulesets as Record<RulePreset, RuleConfig>;
export const THEMES: Record<string, ThemeDef> = { 'san-dinh': sanDinhTheme as ThemeDef };

/** Dấu vân tay của dữ liệu ảnh hưởng tới luật (bản đồ; luật của trận đã nằm trong bản ghi). */
export function contentHash(mapId: string): string {
  const map = MAPS[mapId];
  if (!map) throw new Error(`Unknown map ${mapId}`);
  const text = JSON.stringify(map);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}
