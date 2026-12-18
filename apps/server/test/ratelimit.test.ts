import { describe, expect, it } from 'vitest';
import { RateLimiter } from '../src/ratelimit.js';

describe('RateLimiter', () => {
  it('chặn khi vượt hạn mức và mở lại sau cửa sổ', () => {
    let t = 0;
    const rl = new RateLimiter(() => t);
    for (let i = 0; i < 3; i++) expect(rl.limited('k', 3, 1000)).toBe(false);
    expect(rl.limited('k', 3, 1000)).toBe(true);
    t = 1500;
    expect(rl.limited('k', 3, 1000)).toBe(false);
  });
  it('khóa khác nhau không ảnh hưởng nhau', () => {
    const rl = new RateLimiter(() => 0);
    expect(rl.limited('a', 1, 1000)).toBe(false);
    expect(rl.limited('a', 1, 1000)).toBe(true);
    expect(rl.limited('b', 1, 1000)).toBe(false);
  });
  it('dọn khóa cũ để bộ nhớ không phình', () => {
    let t = 0;
    const rl = new RateLimiter(() => t);
    for (let i = 0; i < 100; i++) rl.limited(`k${i}`, 5, 1000);
    expect(rl.size).toBe(100);
    t = 2 * 3600_000;
    rl.limited('new', 5, 1000);
    expect(rl.size).toBe(1);
  });
});
