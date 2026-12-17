// RNG có seed (mulberry32). Trạng thái là một số nguyên 32-bit nằm trong MatchState,
// nên mọi trận tái hiện được từ (seed + danh sách hành động).

export function nextRandom(state: number): { value: number; state: number } {
  let t = (state + 0x6d2b79f5) | 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: next };
}

export function rollDie(state: number): { value: number; state: number } {
  const r = nextRandom(state);
  return { value: 1 + Math.floor(r.value * 6), state: r.state };
}

/** RNG khả biến dùng cho bot / mô phỏng (không ảnh hưởng RNG của trận). */
export type Rng = () => number;
export function makeRng(seed: number): Rng {
  let s = seed | 0;
  return () => {
    const r = nextRandom(s);
    s = r.state;
    return r.value;
  };
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
