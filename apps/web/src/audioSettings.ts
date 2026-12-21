import { create } from 'zustand';

/** Cài đặt âm thanh của máy này (không ảnh hưởng người khác). Lưu localStorage. */
interface AudioSettings {
  master: number;
  music: number;
  sfx: number;
  musicOn: boolean;
  sfxOn: boolean;
  /** giọng thông báo combo, tách khỏi nhạc nền và hiệu ứng */
  voice: number;
  voiceOn: boolean;
  set: (p: Partial<Omit<AudioSettings, 'set'>>) => void;
}
export const AUDIO_DEFAULTS = { master: 0.8, music: 0.3, sfx: 0.75, musicOn: true, sfxOn: true, voice: 0.9, voiceOn: true };
const KEY = 'ccn.audio.v1';
const clamp = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);
function read(): typeof AUDIO_DEFAULTS {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      master: clamp(o.master, AUDIO_DEFAULTS.master), music: clamp(o.music, AUDIO_DEFAULTS.music), sfx: clamp(o.sfx, AUDIO_DEFAULTS.sfx),
      musicOn: typeof o.musicOn === 'boolean' ? o.musicOn : true, sfxOn: typeof o.sfxOn === 'boolean' ? o.sfxOn : true,
      voice: clamp(o.voice, AUDIO_DEFAULTS.voice), voiceOn: typeof o.voiceOn === 'boolean' ? o.voiceOn : true,
    };
  } catch { return { ...AUDIO_DEFAULTS }; }
}
export const useAudioSettings = create<AudioSettings>((set, get) => ({
  ...read(),
  set: (p) => {
    set(p);
    const { master, music, sfx, musicOn, sfxOn, voice, voiceOn } = get();
    try { localStorage.setItem(KEY, JSON.stringify({ master, music, sfx, musicOn, sfxOn, voice, voiceOn })); } catch { /* chế độ riêng tư */ }
  },
}));
