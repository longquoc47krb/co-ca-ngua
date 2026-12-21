// Lấy bảy lớp của một băng lời bình từ gói atlas trong manifest (tiền tố ID ở announcer.json).
import { atlasCss } from '@ccn/assets';
import { ANNOUNCER, type AnnounceId } from '@ccn/engine';
import { assets, assetsReady, atlas } from '../assets';

/** thứ tự vẽ từ dưới lên; chữ vẽ sau cùng */
export const LAYERS = ['aura', 'particles', 'wingLeft', 'wingRight', 'emblem', 'backplate', 'gemstone'] as const;
export type LayerName = (typeof LAYERS)[number];
export interface LayerImage { url: string; size: string; position: string }
export type LayerArt = Record<LayerName, LayerImage>;

const ready = new Map<AnnounceId, LayerArt>();
const loading = new Set<AnnounceId>();

async function load(id: AnnounceId): Promise<LayerArt | null> {
  await assetsReady();
  const assetId = ANNOUNCER.assets.layers + id;
  if (!assets.get(assetId)) return null;
  const sheet = await atlas(assetId);
  if (!sheet || !LAYERS.every((n) => sheet.frames[n])) return null;
  const image = new Image();
  image.src = sheet.url;
  await image.decode();
  return Object.fromEntries(LAYERS.map((n) => [n, { url: sheet.url, ...atlasCss(sheet.frames[n], sheet) }])) as LayerArt;
}

/** Chỉ trả về bộ đã tải xong: băng đang hiện không chờ mạng và không đổi hình giữa chừng. */
export const peekLayers = (id: AnnounceId): LayerArt | null => ready.get(id) ?? null;

export function preloadLayers(ids: (AnnounceId | null)[]) {
  for (const id of ids) {
    if (!id || ready.has(id) || loading.has(id)) continue;
    loading.add(id);
    void load(id).catch(() => null).then((art) => {
      loading.delete(id);
      if (art) ready.set(id, art);
    });
  }
}
