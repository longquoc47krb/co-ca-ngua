import { atlas } from './assets';
import { THEME } from './theme';

const FRAMES = ['player_card', 'player_card_active', 'player_card_out', 'side_panel', 'log_panel', 'skill_panel', 'energy_frame', 'round_button', 'slot', 'slot_active', 'slot_disabled', 'chat_input', 'top_pill', 'count_badge', 'crown'];
let installing: Promise<boolean> | null = null;

/** Cắt từng khung của ui.hud_atlas thành ảnh riêng (CSS border-image không chọn được vùng con của atlas) và đặt vào biến CSS `--hud-<tên>`. */
export function installHudSkin(): Promise<boolean> {
  return (installing ??= (async () => {
    const sheet = await atlas(THEME.assets.hudAtlas).catch(() => null);
    if (!sheet) return false;
    const img = new Image();
    img.src = sheet.url;
    await img.decode().catch(() => undefined);
    if (!img.naturalWidth) return false;
    const root = document.documentElement;
    for (const name of FRAMES) {
      const f = sheet.frames[name];
      if (!f) continue;
      const c = document.createElement('canvas');
      c.width = f.w; c.height = f.h;
      c.getContext('2d')!.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
      if (blob) root.style.setProperty(`--hud-${name.replace(/_/g, '-')}`, `url(${URL.createObjectURL(blob)})`);
    }
    return true;
  })());
}
