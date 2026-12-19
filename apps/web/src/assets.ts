import { AssetManager, type Frame } from '@ccn/assets';
import { useEffect, useState } from 'react';
import { THEME } from './theme';

export const assets = new AssetManager({
  baseUrl: '/game-assets/',
  onProblem: (p) => console.warn(`[asset] ${p.id}: ${p.reason}${p.detail ? ` — ${p.detail}` : ''} (dùng placeholder)`),
});

let ready: Promise<void> | null = null;
export const assetsReady = () => (ready ??= assets.loadManifest());

const MIME: Record<string, string> = { png: 'image/png', webp: 'image/webp' };
/** Ảnh đã kiểm tra hash, dưới dạng blob URL (sống suốt phiên). */
export async function imageUrl(id: string): Promise<string | null> {
  await assetsReady();
  return assets.load(id, (f) => {
    const path = f.entry.files.find((x) => x.role === 'main')!.path;
    return URL.createObjectURL(new Blob([f.bytes('main')], { type: MIME[path.split('.').pop()!] }));
  }, 'url');
}

export interface Atlas { url: string; frames: Record<string, Frame>; width: number; height: number }
export async function atlas(id: string): Promise<Atlas | null> {
  const url = await imageUrl(id);
  if (!url) return null;
  return assets.load(id, (f) => ({
    url,
    frames: JSON.parse(new TextDecoder().decode(f.bytes('atlas_data'))).frames,
    width: f.entry.meta!.width as number,
    height: f.entry.meta!.height as number,
  }), 'atlas');
}

function useAsync<T>(get: () => Promise<T | null>, key: string): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let live = true;
    void get().then((v) => live && setValue(() => v));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return value;
}
/** Bộ tranh vật phẩm màu đầy đủ (ui.item_art): 128/256 px, ảnh nền trong suốt cho bàn cờ và hiệu ứng dùng/nhặt. */
export interface ItemArt { url(itemId: string, size: '128' | '256' | 'board'): string | null; fx(kind: 'active' | 'pickup'): string | null }
let itemArtLoaded: ItemArt | null = null;
export const itemArtNow = () => itemArtLoaded;
export async function itemArt(): Promise<ItemArt | null> {
  await assetsReady();
  const art = await assets.load('ui.item_art', (f) => {
    const urls = new Map<string, string>();
    f.entry.files.forEach((file, i) => {
      const key = file.path.replace(/^ui\/item_art\/v\d+\//, '');
      urls.set(key, URL.createObjectURL(new Blob([f.bytes('main', i)], { type: 'image/webp' })));
    });
    const art: ItemArt = {
      url: (id, size) => urls.get(`${size}/${id.replace(/^item\./, '')}.webp`) ?? null,
      fx: (kind) => urls.get(`fx/${kind}.webp`) ?? null,
    };
    return art;
  }, 'item-art');
  itemArtLoaded = art;
  return art;
}
/** Tranh kỹ năng nhân vật (`ui.skill_art`): 128 cho nút, 256 cho chi tiết. */
export interface SkillArt { url(id: string, size: '128' | '256'): string | null }
export async function skillArt(): Promise<SkillArt | null> {
  await assetsReady();
  return assets.load('ui.skill_art', (f) => {
    const urls = new Map<string, string>();
    f.entry.files.forEach((file, i) => {
      urls.set(file.path.replace(/^ui\/skill_art\/v\d+\//, ''), URL.createObjectURL(new Blob([f.bytes('main', i)], { type: 'image/webp' })));
    });
    const art: SkillArt = { url: (id, size) => urls.get(`${size}/${id.replace(/^skill\./, '')}.webp`) ?? null };
    return art;
  }, 'skill-art');
}
export const useSkillArt = () => useAsync(skillArt, 'skill-art');
export const useItemArt = () => useAsync(itemArt, 'item-art');
export const useImage = (id: string) => useAsync(() => imageUrl(id), id);
export const useAtlas = (id: string) => useAsync(() => atlas(id), id);

// ảnh mừng thắng chỉ tải khi có kết quả trận
export const preloadTheme = () => assetsReady().then(() => assets.preload(Object.values(THEME.assets).filter((id) => id !== THEME.assets.victoryArt)));
