import { describe, expect, it } from 'vitest';
import { neighGate } from '../src/neigh';
import { flicker, torchTier } from '../src/three/torchMath';

describe('đuốc', () => {
  it('chọn mức theo cài đặt đồ họa', () => {
    expect(torchTier('high', true, false)).toBe('high');
    expect(torchTier('auto', false, false)).toBe('medium');
    expect(torchTier('auto', true, false)).toBe('low');
    expect(torchTier('low', false, false)).toBe('low');
    expect(torchTier('high', false, true)).toBe('low'); // tự hạ vì tụt khung hình
  });
  it('bốn ngọn lệch pha', () => {
    const at = (t: number) => [0, 1, 2, 3].map((i) => flicker(i, t).height.toFixed(3));
    for (const t of [0.4, 1.7, 3.2]) expect(new Set(at(t)).size).toBe(4);
  });
});

describe('tiếng hí', () => {
  it('không chồng: tiếng thường bị bỏ qua khi đang hí, tiếng quan trọng hơn thì ngắt', () => {
    const may = neighGate();
    expect(may('spawn', 0)).toBe(true);
    expect(may('skill', 0.3)).toBe(false);
    expect(may('capture', 0.4)).toBe(true);
    expect(may('home', 0.5)).toBe(false);
    expect(may('level_up', 0.6)).toBe(true);
    expect(may('spawn', 1.5)).toBe(false);
    expect(may('spawn', 2.1)).toBe(true);
  });
});
