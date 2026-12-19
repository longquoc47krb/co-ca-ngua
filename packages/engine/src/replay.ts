import { contentHash } from '@ccn/content';
import { apply, createMatch } from './rules';
import type { Action, MatchState, RuleConfig, Seat } from './types';

/** Tăng khi cùng một bản ghi có thể cho kết quả khác (đổi luật, RNG, bản đồ). */
export const ENGINE_VERSION = 16;

export interface ReplayRecord {
  engineVersion: number;
  seed: number | string;
  config: RuleConfig;
  seats: Seat[];
  mapId: string;
  contentHash?: string;
  characters?: Partial<Record<Seat, string>>;
  items?: boolean;
  skillOverrides?: Partial<Record<Seat, string>>;
  actions: { action: Action }[];
}

export function replay(record: ReplayRecord): MatchState {
  if (record.engineVersion !== ENGINE_VERSION) {
    throw new Error(`Bản ghi thuộc engine v${record.engineVersion}, engine hiện tại v${ENGINE_VERSION}`);
  }
  if (record.contentHash && record.contentHash !== contentHash(record.mapId, Object.values(record.characters ?? {}), record.items)) {
    throw new Error(`Bản đồ ${record.mapId} đã thay đổi so với lúc ghi`);
  }
  let state = createMatch({ seats: record.seats, config: record.config, seed: record.seed, mapId: record.mapId, characters: record.characters, items: record.items, skillOverrides: record.skillOverrides });
  for (const { action } of record.actions) state = apply(state, action).state;
  return state;
}
