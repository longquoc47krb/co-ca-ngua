import { ANNOUNCER, ITEMS } from '@ccn/engine';
import { describe, expect, it } from 'vitest';
import layout from '../src/announcer/itemLayout.json';

describe('băng dùng vật phẩm', () => {
  it('mọi độ hiếm đang có đều có màu', () => {
    for (const item of Object.values(ITEMS)) expect(ANNOUNCER.item.rarities[item.rarity]?.color).toMatch(/^#/);
  });
  it('bảy lớp và ổ ảnh vật phẩm nằm trong khung', () => {
    const [w, h] = layout.canvas;
    expect(Object.keys(layout.layers)).toHaveLength(7);
    for (const [x, y, bw, bh] of [...Object.values(layout.layers), layout.socket]) {
      expect(x >= 0 && y >= 0 && x + bw <= w && y + bh <= h).toBe(true);
    }
  });
});
