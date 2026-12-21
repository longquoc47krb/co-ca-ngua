// Tích hợp: trận đấu máy qua MatchController (đường đi của online, offline và đấu máy).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Seat, StampedEvent } from '@ccn/engine';
import { MatchController, type MatchSeat } from '../src';

const CHARS = ['c08', 'c01', 'c02', 'c07'];
const bot = (s: Seat): MatchSeat => ({ seat: s, character: CHARS[s], kind: s === 0 ? 'human' : 'bot', level: 'medium', name: `p${s}`, userId: s === 0 ? 'u0' : undefined, status: s === 0 ? 'online' : 'bot', timeouts: 0, lastSeq: 0 });

describe('lời bình trong trận thật', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('mọi người xem nhận cùng lời bình, mã không trùng, victory khớp người thắng', async () => {
    const sent: any[] = [];
    let ranking: Seat[] | null = null;
    const m = new MatchController({
      id: 'm', seats: [0, 1, 2, 3].map((s) => bot(s as Seat)), preset: 'nhanh', stopOnFirstWinner: true, seed: 'cd'.repeat(32), seedHash: '', botSeed: 2,
      items: true,
      emit: (e, p) => { if (e === 'game:events') sent.push(p); }, onEnd: (r) => { ranking = r.ranking; }, turnTimer: true, timeLimit: false,
    });
    m.start();
    for (let i = 0; i < 20000 && !ranking; i++) await vi.advanceTimersByTimeAsync(5000);
    expect(ranking).not.toBeNull();
    const events = sent.flatMap((p) => p.events as StampedEvent[]);
    const calls = events.flatMap((e) => (e.type === 'announce' ? [e] : []));
    expect(new Set(events.map((e) => e.seq)).size).toBe(events.length);
    expect(calls.filter((c) => c.ids.includes('first_kick'))).toHaveLength(1);
    expect(calls.filter((c) => c.ids.includes('first_finish'))).toHaveLength(1);
    expect(calls.filter((c) => c.ids.includes('victory'))).toMatchObject([{ seat: ranking![0] }]);
    // mỗi cú đá từ quân thứ 2 trong lượt đều có đúng một lời bình combo ngay sau
    events.forEach((e, i) => { if (e.type === 'captured' && e.streak >= 2) expect(events[i + 1].type).toBe('announce'); });
    // nối lại: ảnh chụp trạng thái không kèm sự kiện cũ
    expect(JSON.stringify(m.snapshot(0))).not.toContain('"type":"announce"');
  });
});
