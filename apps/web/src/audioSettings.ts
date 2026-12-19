import { create } from 'zustand';

/** Cài đặt âm thanh của máy này (không ảnh hưởng người khác). Lưu localStorage. */
interface AudioSettings {
  master: number;
  music: number;
  sfx: number;
  musicOn: boolean;
  sfxOn: boolean;
  set: (p: Partial<Omit<AudioSettings, 'set'>>) => void;
}
export const AUDIO_DEFAULTS = { master: 0.8, music: 0.3, sfx: 0.75, musicOn: true, sfxOn: true };
const KEY = 'ccn.audio.v1';
const clamp = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);
function read(): typeof AUDIO_DEFAULTS {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      master: clamp(o.master, AUDIO_DEFAULTS.master), music: clamp(o.music, AUDIO_DEFAULTS.music), sfx: clamp(o.sfx, AUDIO_DEFAULTS.sfx),
      musicOn: typeof o.musicOn === 'boolean' ? o.musicOn : true, sfxOn: typeof o.sfxOn === 'boolean' ? o.sfxOn : true,
    };
  } catch { return { ...AUDIO_DEFAULTS }; }
}
export const useAudioSettings = create<AudioSettings>((set, get) => ({
  ...read(),
  set: (p) => {
    set(p);
    const { master, music, sfx, musicOn, sfxOn } = get();
    try { localStorage.setItem(KEY, JSON.stringify({ master, music, sfx, musicOn, sfxOn })); } catch { /* chế độ riêng tư */ }
  },
}));
