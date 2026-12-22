import { describe, expect, it } from 'vitest';
import { rankRows } from '../src/standings';

describe('bảng xếp hạng trong trận', () => {
  it('sắp theo điểm giảm dần và đánh hạng', () => {
    const r = rankRows([{ s: 0, v: 10 }, { s: 1, v: 50 }, { s: 2, v: 30 }], (x) => x.v);
    expect(r.map((x) => [x.row.s, x.rank])).toEqual([[1, 1], [2, 2], [0, 3]]);
  });
  it('bằng điểm thì cùng hạng, hạng kế tiếp nhảy cóc', () => {
    const r = rankRows([{ s: 0, v: 20 }, { s: 1, v: 20 }, { s: 2, v: 5 }], (x) => x.v);
    expect(r.map((x) => x.rank)).toEqual([1, 1, 3]);
    expect(r.map((x) => x.row.s)).toEqual([0, 1, 2]);
  });
});
