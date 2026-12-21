import { ANNOUNCE_IDS, ANNOUNCER } from '@ccn/engine';
import { describe, expect, it } from 'vitest';
import layout from '../src/announcer/layout.json';
import { fxOf, timeline } from '../src/announcer/timeline';

describe('màn diễn lời bình', () => {
  it('danh hiệu đặc biệt có preset riêng, combo thì không; danh hiệu nào cũng có bố cục lớp', () => {
    expect(ANNOUNCE_IDS.filter((id) => fxOf(id) !== 'combo')).toHaveLength(8);
    expect(fxOf('victory')).toBe('royal_reveal');
    expect(fxOf('double_kick')).toBe('combo');
    for (const id of ANNOUNCE_IDS) expect(Object.keys(layout.events[id].layers)).toHaveLength(7);
  });
  it('các pha đúng thứ tự và kịp kết thúc trong thời gian hiện ngắn nhất', () => {
    for (const ms of [1100, ...ANNOUNCE_IDS.map((id) => ANNOUNCER.events[id].durationMs)]) {
      const t = timeline(ms, false, false);
      expect(t.wingsAt).toBeLessThan(t.emblemAt);
      expect(t.emblemAt).toBeLessThan(t.textAt);
      expect(t.textAt).toBeLessThan(t.burstAt);
      expect(t.burstAt).toBeLessThan(ms - t.exitMs);
    }
  });
  it('nâng cấp đập chữ sớm hơn; giảm chuyển động thì không chờ', () => {
    expect(timeline(1600, true, false).textAt).toBeLessThan(timeline(1600, false, false).textAt);
    expect(timeline(1600, false, true)).toMatchObject({ textAt: 0, burstAt: 0 });
  });
});
