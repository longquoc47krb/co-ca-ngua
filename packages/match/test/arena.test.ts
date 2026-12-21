import { ARENAS, DEFAULT_ARENA_ID } from '@ccn/engine';
import { describe, expect, it } from 'vitest';
import { MatchController } from '../src';

const meta = (arena?: string) => new MatchController({
  id: 'm', preset: 'nhanh', stopOnFirstWinner: false, seed: 'ab'.repeat(32), seedHash: '', botSeed: 1, arena,
  seats: [0, 2].map((seat) => ({ seat: seat as 0 | 2, kind: 'bot' as const, level: 'easy' as const, name: `Máy ${seat}`, status: 'bot' as const, timeouts: 0, lastSeq: 0 })),
  emit: () => {}, onEnd: () => {}, turnTimer: false, timeLimit: false,
}).meta().arena;

describe('bản đồ của trận', () => {
  it('gửi đúng bản đồ đã chọn cho mọi người', () => {
    for (const id of Object.keys(ARENAS)) expect(meta(id)).toBe(id);
  });
  it('thiếu hoặc id lạ thì về mặc định', () => {
    expect(meta()).toBe(DEFAULT_ARENA_ID);
    expect(meta('khong-co')).toBe(DEFAULT_ARENA_ID);
    expect(meta('toString')).toBe(DEFAULT_ARENA_ID);
  });
});
