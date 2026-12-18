// SkillAudioManager: năm tiếng cho mỗi nhân vật (kích hoạt, tích năng lượng, va chạm, không khí, chuyển cảnh),
// tổng hợp bằng WebAudio từ `audio` trong cinematics.json. Âm lượng và công tắc riêng khỏi âm thanh chung.
import type { CinematicDef } from '@ccn/engine';
import { ac } from '../sound';
import { useCinematicSettings } from './settings';

type Audio = CinematicDef['audio'];
const vol = () => { const s = useCinematicSettings.getState(); return s.skillSfx ? s.skillVolume : 0; };

function tone(freq: number, dur: number, type: OscillatorType, v: number, delay = 0, slideTo?: number) {
  const c = ac(); const k = vol(); if (!c || !k) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * k), t0 + Math.min(0.05, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.03);
}
/** Nhiễu có màu theo nguyên tố; `sweep` quét tần số bộ lọc. */
function noise(kind: Audio['noise'], dur: number, v: number, delay = 0, sweep?: [number, number]) {
  const c = ac(); const k = vol(); if (!c || !k) return;
  const t0 = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
  const d = buf.getChannelData(0);
  const crackle = kind === 'crackle' || kind === 'fire';
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (crackle ? (Math.random() < 0.08 ? 1 : 0.15) : 1) * (1 - i / d.length);
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  const base = { air: 2400, rumble: 160, crackle: 3200, rustle: 4200, water: 900, fire: 1400 }[kind];
  f.type = kind === 'rumble' || kind === 'water' ? 'lowpass' : 'bandpass';
  f.frequency.setValueAtTime(sweep?.[0] ?? base, t0);
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep[1], t0 + dur);
  g.gain.value = v * k; s.buffer = buf; s.connect(f).connect(g).connect(c.destination); s.start(t0);
}

export const SkillAudio = {
  /** vào cảnh */
  transition(a: Audio) { noise('air', 0.28, 0.1, 0, [600, 4000]); tone(a.root / 2, 0.18, 'triangle', 0.05); },
  /** tên chiêu hiện ra */
  activation(a: Audio) { tone(a.root, 0.4, a.wave, 0.1); tone(a.root * 1.5, 0.45, a.wave, 0.07, 0.04); tone(a.root * 2, 0.5, 'sine', 0.05, 0.08); },
  /** tích năng lượng: nâng dần tần số */
  charging(a: Audio, ms: number) { const d = ms / 1000; tone(a.root, d, a.wave, 0.06, 0, a.root * 2.4); noise(a.noise, d, 0.05, 0, [300, 3000]); },
  /** va chạm */
  impact(a: Audio) { noise(a.noise, 0.5, 0.2); tone(a.root / 2, 0.45, 'sine', 0.16, 0, Math.max(40, a.root / 5)); tone(a.root * 3, 0.25, 'triangle', 0.06, 0.02); },
  /** không khí nguyên tố nền suốt cảnh */
  ambience(a: Audio, ms: number) { tone(a.root / 2, ms / 1000, 'sine', 0.03); noise(a.noise, ms / 1000, 0.025); },
};
