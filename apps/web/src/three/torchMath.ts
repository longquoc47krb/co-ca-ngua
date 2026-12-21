// Phần tính toán thuần của đuốc: tách khỏi three.js để kiểm thử.
import type { Gfx } from '../quality';

export type TorchTier = 'high' | 'medium' | 'low';
/** Cao = đầy đủ; Tự động trên máy khỏe = vừa; Thấp, máy yếu hoặc đã tự hạ vì tụt khung hình = nhẹ. */
export const torchTier = (gfx: Gfx, weak: boolean, lowered: boolean): TorchTier =>
  lowered || gfx === 'low' || (gfx === 'auto' && weak) ? 'low' : gfx === 'high' ? 'high' : 'medium';

export const EMBERS_PER_TORCH: Record<TorchTier, number> = { high: 14, medium: 5, low: 0 };

/** Nhịp bập bùng của ngọn thứ `i`: mỗi ngọn lệch pha và lệch tần số nên không bao giờ cử động cùng nhau. */
export function flicker(i: number, t: number) {
  const p = i * 1.9, f = 1 + i * 0.07;
  const a = Math.sin(t * 9.3 * f + p), b = Math.sin(t * 23.1 * f + p * 2.3), c = Math.sin(t * 4.7 * f + p * 0.6);
  return {
    height: 1 + a * 0.09 + b * 0.05 + c * 0.06,
    width: 1 - a * 0.06 + c * 0.04,
    tiltX: c * 0.07 + b * 0.025,
    tiltZ: Math.sin(t * 3.1 * f + p * 1.4) * 0.09,
    glow: 1 + a * 0.16 + b * 0.1,
  };
}
