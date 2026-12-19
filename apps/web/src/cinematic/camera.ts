// CameraEffectManager: rung nhẹ và nhấn khung nhìn quanh bàn cờ. Không ảnh hưởng gameplay; tắt khi giảm chuyển động.
import { prefersReducedMotion } from './settings';

export const CameraEffects = {
  /** `power` 0–1: biên độ rung tối đa ≈ 4px, tối đa 260ms, không nhấp nháy. */
  shake(power: number) {
    if (prefersReducedMotion()) return;
    const el = document.querySelector<HTMLElement>('.board-area');
    if (!el || !el.animate) return;
    const a = Math.min(4, 4 * power);
    el.animate(
      [{ transform: 'translate(0,0)' }, { transform: `translate(${a}px,${-a * 0.6}px)` }, { transform: `translate(${-a}px,${a * 0.5}px)` }, { transform: `translate(${a * 0.5}px,${a * 0.3}px)` }, { transform: 'translate(0,0)' }],
      { duration: 260, easing: 'ease-out' },
    );
  },
  /** nhấn nhẹ vào bàn cờ lúc bắt đầu cảnh */
  focus(ms: number) {
    if (prefersReducedMotion()) return;
    const el = document.querySelector<HTMLElement>('.board-area');
    if (!el || !el.animate) return;
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.025)' }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-in-out' });
  },
};
