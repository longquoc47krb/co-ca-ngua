// Chất lượng đồ họa: Tự động (đo máy + tự hạ khi tụt khung hình), Thấp, Cao. Lưu trên máy này.
export type Gfx = 'auto' | 'low' | 'high';
const KEY = 'ccn.gfx.v1';
const read = (): Gfx => { try { const v = localStorage.getItem(KEY); return v === 'low' || v === 'high' ? v : 'auto'; } catch { return 'auto'; } };
let gfx: Gfx = typeof localStorage === 'undefined' ? 'auto' : read();

/** Máy yếu: ít nhân CPU, ít RAM, màn hình cảm ứng nhỏ, hoặc bộ vẽ phần mềm. */
export function weakDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const n = navigator as Navigator & { deviceMemory?: number };
  if ((n.hardwareConcurrency ?? 8) <= 4) return true;
  if ((n.deviceMemory ?? 8) <= 4) return true;
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500;
}
export const getGfx = () => gfx;
/** Bắt đầu ở chế độ nhẹ ngay từ khung hình đầu tiên (không phải đợi tụt fps). */
export const startLow = (): boolean => gfx === 'low' || (gfx === 'auto' && weakDevice());
export function setGfx(v: Gfx) {
  gfx = v;
  try { localStorage.setItem(KEY, v); } catch { /* chế độ riêng tư */ }
  applyGfx();
  listeners.forEach((f) => f());
}
const listeners = new Set<() => void>();
export const onGfxChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
/** CSS đọc thuộc tính này để bỏ hiệu ứng nặng (blur, aura động…). */
export function applyGfx(forceLow = false) {
  if (typeof document !== 'undefined') document.documentElement.dataset.gfx = forceLow || startLow() ? 'low' : 'high';
}
applyGfx();
