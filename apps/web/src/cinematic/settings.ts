import { create } from 'zustand';

export type Motion = 'auto' | 'reduce' | 'full';
export type CinematicMode = 'full' | 'quick' | 'minimal';
interface Settings {
  mode: CinematicMode;
  /** tiếng của tuyệt chiêu, tắt riêng khỏi âm thanh chung */
  skillSfx: boolean;
  skillVolume: number;
  /** chuyển động: theo hệ điều hành, luôn giảm, hoặc luôn đầy đủ (bỏ qua cài đặt hệ điều hành) */
  motion: Motion;
  set: (p: Partial<Pick<Settings, 'mode' | 'skillSfx' | 'skillVolume' | 'motion'>>) => void;
}
const KEY = 'ccn.cinematic.v1';
const read = (): Partial<Settings> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };
const saved = read();
const osReduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const useCinematicSettings = create<Settings>((set, get) => ({
  mode: saved.mode === 'minimal' ? 'quick' : saved.mode ?? (osReduced() ? 'quick' : 'full'),
  skillSfx: saved.skillSfx ?? true,
  skillVolume: saved.skillVolume ?? 0.8,
  motion: saved.motion === 'reduce' || saved.motion === 'full' ? saved.motion : 'auto',
  set: (p) => {
    set(p);
    const { mode, skillSfx, skillVolume, motion } = get();
    try { localStorage.setItem(KEY, JSON.stringify({ mode, skillSfx, skillVolume, motion })); } catch { /* chế độ riêng tư */ }
    applyMotion();
  },
}));
/** Giảm chuyển động có hiệu lực không (theo lựa chọn của người chơi, mặc định theo hệ điều hành). */
export const prefersReducedMotion = (): boolean => {
  const m = useCinematicSettings.getState().motion;
  return m === 'reduce' || (m === 'auto' && osReduced());
};
/** CSS đọc thuộc tính này thay cho media query để người chơi tự bật/tắt được. */
export function applyMotion() {
  if (typeof document !== 'undefined') document.documentElement.dataset.motion = prefersReducedMotion() ? 'reduce' : 'full';
}
applyMotion();
if (typeof matchMedia === 'function') matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', applyMotion);
