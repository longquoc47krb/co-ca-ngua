// Lấy bảy lớp của một băng lời bình. Nguồn thật là gói atlas trong manifest (tiền tố ID ở announcer.json);
// bản dev có thể cắm nguồn tạm khi gói chưa được giao (xem fixture.ts).
import { atlasCss } from '@ccn/assets';
import { ANNOUNCER, type AnnounceId } from '@ccn/engine';
import { assets, assetsReady, atlas } from '../assets';

/** thứ tự vẽ từ dưới lên; chữ vẽ sau cùng */
export const LAYERS = ['aura', 'particles', 'wingLeft', 'wingRight', 'emblem', 'backplate', 'gemstone'] as const;
export type LayerName = (typeof LAYERS)[number];
export interface LayerImage { url: string; size: string; position: string }
export type LayerArt = Record<LayerName, LayerImage>;
export type Fixture = (id: AnnounceId) => Record<LayerName, string> | null;

const ready = new Map<AnnounceId, LayerArt>();
const loading = new Set<AnnounceId>();
let fixture: Fixture | null = null;
let generation = 0;

export function setFixture(next: Fixture | null) {
  if (next === fixture) return;
  fixture = next;
  generation++;
  ready.clear();
  loading.clear();
}

const decode = (url: string) => { const i = new Image(); i.src = url; return i.decode(); };

async function load(id: AnnounceId): Promise<LayerArt | null> {
  await assetsReady();
  const assetId = ANNOUNCER.assets.layers + id;
  if (assets.get(assetId)) {
    const sheet = await atlas(assetId);
    if (!sheet || !LAYERS.every((n) => sheet.frames[n])) return null;
    await decode(sheet.url);
    return Object.fromEntries(LAYERS.map((n) => [n, { url: sheet.url, ...atlasCss(sheet.frames[n], sheet) }])) as LayerArt;
  }
  const files = fixture?.(id);
  if (!files) return null;
  await Promise.all(LAYERS.map((n) => decode(files[n])));
  return Object.fromEntries(LAYERS.map((n) => [n, { url: files[n], size: '100% 100%', position: '0 0' }])) as LayerArt;
}

/** Chỉ trả về bộ đã tải xong: băng đang hiện không chờ mạng và không đổi hình giữa chừng. */
export const peekLayers = (id: AnnounceId): LayerArt | null => ready.get(id) ?? null;

export function preloadLayers(ids: (AnnounceId | null)[]) {
  for (const id of ids) {
    if (!id || ready.has(id) || loading.has(id)) continue;
    loading.add(id);
    const from = generation;
    void load(id).catch(() => null).then((art) => {
      if (from !== generation) return;
      loading.delete(id);
      if (art) ready.set(id, art);
    });
  }
}
