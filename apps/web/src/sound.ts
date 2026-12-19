// Âm thanh tổng hợp bằng WebAudio: mỗi loại sự kiện một âm riêng (mục 11.3), không cần tệp âm thanh.
let ctx: AudioContext | null = null;
let enabled = true;
export const setSoundEnabled = (on: boolean) => { enabled = on; };

export function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, delay = 0, slideTo?: number) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur: number, vol = 0.1) {
  const c = ac(); if (!c) return;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 1800;
  g.gain.value = vol; s.buffer = buf; s.connect(f).connect(g).connect(c.destination); s.start();
}

export const sfx = {
  roll() { noise(0.45, 0.14); tone(220, 0.1, 'square', 0.04, 0.35); },
  hop() { tone(520 + Math.random() * 80, 0.07, 'triangle', 0.09); noise(0.04, 0.05); }, // tiếng vó
  capture() { tone(420, 0.35, 'sawtooth', 0.1, 0, 90); noise(0.25, 0.12); },
  /** đá liên tiếp: chuỗi nốt đi lên, chuỗi càng dài càng cao và dài */
  streak(n: number) { const k = Math.min(n, 4); [392, 523, 659, 784, 1047, 1319].slice(0, k + 2).forEach((f, i) => tone(f * (1 + (k - 2) * 0.12), 0.18, 'square', 0.07, 0.12 + i * 0.07)); },
  bonus() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, i * 0.08)); },
  home() { tone(660, 0.12, 'sine', 0.12); tone(880, 0.18, 'sine', 0.12, 0.1); },
  turn() { tone(740, 0.12, 'sine', 0.1); tone(990, 0.16, 'sine', 0.1, 0.1); },
  trap() { tone(200, 0.3, 'square', 0.08, 0, 80); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.13, i * 0.12)); },
  cutin() { noise(0.35, 0.09); tone(330, 0.3, 'sawtooth', 0.07, 0, 990); tone(784, 0.35, 'triangle', 0.12, 0.22); tone(1175, 0.4, 'sine', 0.09, 0.3); },
  cutinItem() { tone(880, 0.12, 'triangle', 0.1); tone(1320, 0.22, 'sine', 0.1, 0.09); },
  click() { tone(600, 0.05, 'sine', 0.06); },
  select() { tone(520, 0.07, 'triangle', 0.08); tone(780, 0.1, 'triangle', 0.08, 0.06); },
  error() { tone(160, 0.15, 'square', 0.07); },
};
