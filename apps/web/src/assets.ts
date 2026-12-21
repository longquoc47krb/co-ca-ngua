import { AssetManager, type Frame } from '@ccn/assets';
import { useEffect, useState } from 'react';
import { THEME } from './theme';

export const assets = new AssetManager({
  baseUrl: '/game-assets/',
  onProblem: (p) => console.warn(`[asset] ${p.id}: ${p.reason}${p.detail ? ` — ${p.detail}` : ''} (dùng placeholder)`),
});

let ready: Promise<void> | null = null;
// đọc manifest hỏng thì lần gọi sau đọc lại
export const assetsReady = () => (ready ??= assets.loadManifest().then(() => { if (!assets.manifestLoaded) ready = null; }));

const MIME: Record<string, string> = { png: 'image/png', webp: 'image/webp' };
/** Ảnh đã kiểm tra hash, dưới dạng blob URL (sống suốt phiên). */
export async function imageUrl(id: string): Promise<string | null> {
  if (!id) return null; // asset tùy chọn chưa có: nơi gọi truyền ID rỗng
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
  // bộ gốc (ui.item_art) và bộ 20 vật phẩm mới (ui.item_art_v3, A25) dùng chung một bảng tra
  const load = (id: string, prefix: RegExp) => assets.load(id, (f) => {
    const urls = new Map<string, string>();
    f.entry.files.forEach((file, i) => {
      urls.set(file.path.replace(prefix, ''), URL.createObjectURL(new Blob([f.bytes('main', i)], { type: 'image/webp' })));
    });
    return urls;
  }, id === 'ui.item_art' ? 'item-art' : id === 'ui.item_art_v3' ? 'item-art-v3' : 'item-art-v4').catch(() => new Map<string, string>());
  const [base0, v30, v40] = await Promise.all([load('ui.item_art', /^ui\/item_art\/v\d+\//), load('ui.item_art_v3', /^ui\/item_art_v3\/v\d+\//), load('ui.item_art_v4', /^ui\/item_art_v4\/v\d+\//)]);
  const base = base0 ?? new Map<string, string>(), extra = new Map<string, string>([...(v30 ?? []), ...(v40 ?? [])]);
  const find = (key: string) => base.get(key) ?? extra.get(key);
  const art: ItemArt = {
    // bộ mới chỉ có 128 và 256: ô trên bàn cờ dùng bản 256
    url: (id, size) => find(`${size}/${id.replace(/^item\./, '')}.webp`) ?? (size === 'board' ? extra.get(`256/${id.replace(/^item\./, '')}.webp`) ?? null : null),
    fx: (kind) => base.get(`fx/${kind}.webp`) ?? null,
  };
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
export const preloadTheme = () => assetsReady().then(() => assets.preload(Object.values(THEME.assets).filter((id) => id !== THEME.assets.victoryArt && id !== THEME.assets.teamVictory)));
