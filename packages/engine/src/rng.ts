// RNG của trận: keystream ChaCha20 với khóa 256-bit. Thuần và đồng bộ (chạy được ở server lẫn trình duyệt),
// trạng thái {key, counter} nằm trong MatchState nên trận tái hiện được từ (seed + danh sách hành động).
// Không suy ra được khóa từ các lần tung đã thấy. RNG của bot/mô phỏng (makeRng) tách riêng bên dưới.

export interface RngState {
  key: string; // 64 ký tự hex — bí mật, không bao giờ gửi cho client khi trận đang chạy
  counter: number;
}

/**
 * seed chuỗi: 64 ký tự hex (server dùng 32 byte ngẫu nhiên).
 * seed số: chỉ dành cho test và mô phỏng — đoán được, không dùng cho trận thật.
 */
export function seedState(seed: number | string): RngState {
  const key = typeof seed === 'number' ? (seed >>> 0).toString(16).padStart(64, '0') : seed.toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(key)) throw new Error('Seed phải là 64 ký tự hex');
  return { key, counter: 0 };
}

const rotl = (v: number, n: number) => (v << n) | (v >>> (32 - n));

function quarter(x: Uint32Array, a: number, b: number, c: number, d: number) {
  x[a] += x[b]; x[d] = rotl(x[d] ^ x[a], 16);
  x[c] += x[d]; x[b] = rotl(x[b] ^ x[c], 12);
  x[a] += x[b]; x[d] = rotl(x[d] ^ x[a], 8);
  x[c] += x[d]; x[b] = rotl(x[b] ^ x[c], 7);
}

/** Một khối ChaCha20 (nonce = 0), trả về 16 từ 32-bit. */
export function chachaBlock(keyHex: string, counter: number): Uint32Array {
  const input = new Uint32Array(16);
  input.set([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574]);
  for (let i = 0; i < 8; i++) {
    let word = 0;
    for (let b = 0; b < 4; b++) word |= parseInt(keyHex.substr(i * 8 + b * 2, 2), 16) << (8 * b); // little-endian
    input[4 + i] = word;
  }
  input[12] = counter;
  const x = input.slice();
  for (let round = 0; round < 10; round++) {
    quarter(x, 0, 4, 8, 12); quarter(x, 1, 5, 9, 13); quarter(x, 2, 6, 10, 14); quarter(x, 3, 7, 11, 15);
    quarter(x, 0, 5, 10, 15); quarter(x, 1, 6, 11, 12); quarter(x, 2, 7, 8, 13); quarter(x, 3, 4, 9, 14);
  }
  for (let i = 0; i < 16; i++) x[i] += input[i];
  return x;
}

/** Số nguyên đều trong [0, n). Loại bỏ phần dư để không lệch. */
export function randomInt(state: RngState, n: number): { value: number; state: RngState } {
  const limit = Math.floor(0x100000000 / n) * n;
  for (let counter = state.counter; ; counter++) {
    for (const word of chachaBlock(state.key, counter)) {
      if (word < limit) return { value: word % n, state: { key: state.key, counter: counter + 1 } };
    }
  }
}

/** Khóa con độc lập (khối cuối của keystream, không lần tung nào dùng tới). */
export function deriveState(state: RngState): RngState {
  const words = chachaBlock(state.key, 0xffffffff);
  return { key: Array.from(words.slice(0, 8), (w) => w.toString(16).padStart(8, '0')).join(''), counter: 0 };
}

export function rollDie(state: RngState): { value: number; state: RngState } {
  const r = randomInt(state, 6);
  return { value: 1 + r.value, state: r.state };
}

/** RNG khả biến (mulberry32) cho bot / mô phỏng — không ảnh hưởng RNG của trận. */
export type Rng = () => number;
export function makeRng(seed: number): Rng {
  let s = seed | 0;
  return () => {
    let t = (s + 0x6d2b79f5) | 0;
    s = t;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
