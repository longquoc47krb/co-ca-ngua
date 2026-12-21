import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import statuses from '../../../packages/content/packs/status_effects.json';

// trạng thái không có hình nào sẽ hiện dấu "?" trên đầu quân
describe('biểu tượng trạng thái trên đầu quân', () => {
  // lấy đúng bản atlas đang dùng theo manifest, để Codex lên phiên bản mới thì test vẫn đúng
  const json = <T,>(path: string) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8')) as T;
  const entry = json<{ assets: { id: string; files: { path: string }[] }[] }>('docs/assets/ASSET_MANIFEST.json').assets.find((x) => x.id === 'ui.status_icon_atlas')!;
  const atlas = json<{ frames: Record<string, unknown> }>(`assets/runtime/${entry.files[0]!.path.replace(/\.png$/, '.json')}`);
  it.each(Object.keys(statuses.statuses))('%s có hình', (kind) => {
    expect(kind in atlas.frames).toBe(true);
  });
});
