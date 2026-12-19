import { clientMessages } from '@ccn/protocol';
import { describe, expect, it } from 'vitest';

describe('giao thức: mục tiêu kỹ năng', () => {
  it('nhận mức chỉnh xúc xắc âm, chặn số ngoài tầm', () => {
    const msg = (target: number) => clientMessages['game:action'].safeParse({ matchId: 'm1', seq: 1, action: { type: 'use_skill', target, target2: 0 } });
    expect(msg(-2).success).toBe(true);
    expect(msg(-7).success).toBe(false);
  });
});
