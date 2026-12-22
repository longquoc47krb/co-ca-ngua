import { describe, expect, it } from 'vitest';
import { trapPick, trapTiles } from '../src/trapAim';

describe('chạm ô để đặt bẫy', () => {
  const tileOf = (piece: number, back: number) => (piece === 1 ? 10 : 12) - back;
  it('mỗi ô một phương án, giải mã ra đúng quân và số ô lùi', () => {
    const list = trapTiles({ 1: [0, 1], 2: [0, 2] }, tileOf);
    expect(list.map((c) => c.tiles[0]).sort((a, b) => a - b)).toEqual([9, 10, 12]); // ô 10 cả hai quân với tới
    for (const c of list) {
      const { piece, back } = trapPick(c.value);
      expect(tileOf(piece, back)).toBe(c.tiles[0]);
    }
  });
});
