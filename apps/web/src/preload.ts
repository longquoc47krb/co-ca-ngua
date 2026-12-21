// Tải asset hai chặng: chặng 'menu' trước khi vào sảnh, chặng 'match' chạy ngầm và chặn trước khi vào trận.
// Phải tải đủ mới đi tiếp; file lỗi thì đợi người chơi bấm "Thử lại".
import { create } from 'zustand';
import { ANNOUNCER, CHARACTERS } from '@ccn/engine';
import { assets, assetsReady } from './assets';
import { canOgg } from './sound';
import { THEME } from './theme';

export type StageName = 'menu' | 'match';
export interface Stage { done: boolean; loaded: number; total: number; error: boolean }
const empty: Stage = { done: false, loaded: 0, total: 0, error: false };
export const useLoading = create<{ menu: Stage; match: Stage; gate: boolean }>(() => ({ menu: empty, match: empty, gate: false }));
const patch = (name: StageName, part: Partial<Stage>) => useLoading.setState((s) => ({ [name]: { ...s[name], ...part } }));

const MENU_KEYS = ['welcomeBackground', 'logo', 'welcomeArt', 'lobbyArt', 'lobbyBackground', 'navIcons', 'icons', 'emblems', 'modeIcons', 'teamBadges', 'piece'] as const;

/** Tư thế cut-in chỉ tải khi trong trận thật sự có người dùng (giống danh sách precache). */
function idsFor(name: StageName): string[] {
  const menu = [...MENU_KEYS.map((k) => THEME.assets[k]), ...assets.ids().filter((id) => id.includes('sfx_ui'))];
  if (name === 'menu') return menu;
  const skip = new Set<string>([...menu, ...Object.values(CHARACTERS).map((c) => c.assets.cutinPose)]);
  // ngựa áo khoác cũ đã được tủ đồ ghép lớp thay thế, không còn nơi nào vẽ
  return assets.ids().filter((id) => !skip.has(id) && !id.startsWith('piece.horse.courier_')
    // lớp của băng lời bình và băng vật phẩm tải khi sắp cần: không chặn vào trận, chơi offline không cần có sẵn
    && !id.startsWith(ANNOUNCER.assets.layers) && !id.startsWith(ANNOUNCER.item.layers));
}

let wake: (() => void)[] = [];
export function retryLoading() {
  for (const name of ['menu', 'match'] as const) patch(name, { error: false });
  wake.splice(0).forEach((go) => go());
}

async function run(name: StageName) {
  for (;;) {
    await assetsReady();
    if (assets.manifestLoaded) {
      const ogg = canOgg();
      // âm thanh có hai định dạng, máy chỉ cần một
      const failed = await assets.prefetch(idsFor(name), {
        pick: (f, id) => !id.startsWith('audio.') || f.role === 'atlas_data' || (ogg ? f.role !== 'fallback' : f.role !== 'main'),
        onProgress: (loaded, total) => patch(name, { loaded, total }),
      });
      if (!failed.length) return patch(name, { done: true });
    }
    patch(name, { error: true });
    await new Promise<void>((go) => wake.push(go));
  }
}

const runs: Partial<Record<StageName, Promise<void>>> = {};
const ensure = (name: StageName) => (runs[name] ??= run(name));

export function startLoading() { void ensure('menu').then(() => ensure('match')); }

/** Gọi trước mọi lối vào trận: chưa đủ thì hiện màn tải cho tới khi đủ. */
export async function gateMatch() {
  if (useLoading.getState().match.done) return;
  useLoading.setState({ gate: true });
  await ensure('menu');
  await ensure('match');
  useLoading.setState({ gate: false });
}
