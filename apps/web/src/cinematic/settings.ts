import { create } from 'zustand';

export type CinematicMode = 'full' | 'quick' | 'minimal';
interface Settings {
  mode: CinematicMode;
  /** tiếng của tuyệt chiêu, tắt riêng khỏi âm thanh chung */
  skillSfx: boolean;
  skillVolume: number;
  set: (p: Partial<Pick<Settings, 'mode' | 'skillSfx' | 'skillVolume'>>) => void;
}
const KEY = 'ccn.cinematic.v1';
const read = (): Partial<Settings> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };
const saved = read();
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const useCinematicSettings = create<Settings>((set, get) => ({
  mode: saved.mode === 'minimal' ? 'quick' : saved.mode ?? (reduced() ? 'quick' : 'full'),
  skillSfx: saved.skillSfx ?? true,
  skillVolume: saved.skillVolume ?? 0.8,
  set: (p) => {
    set(p);
    const { mode, skillSfx, skillVolume } = get();
    try { localStorage.setItem(KEY, JSON.stringify({ mode, skillSfx, skillVolume })); } catch { /* chế độ riêng tư */ }
  },
}));
export const prefersReducedMotion = reduced;
