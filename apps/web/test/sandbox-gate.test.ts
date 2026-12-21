import { describe, expect, it } from 'vitest';
import { tapCounter } from '../src/sandboxGate';

describe('mở chế độ thử nghiệm bằng chạm', () => {
  it('đủ 7 lần liền thì xong; ngừng lâu thì đếm lại', () => {
    const tap = tapCounter();
    for (let i = 0; i < 6; i++) expect(tap(i * 200)).toBe(6 - i);
    expect(tap(1200)).toBe(0);
    expect(tap(1400)).toBe(6); // đếm lại từ đầu
    expect(tap(5000)).toBe(6);
  });
});
