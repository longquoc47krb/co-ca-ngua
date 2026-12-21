import { describe, expect, it } from 'vitest';
import type { AnnounceId } from '@ccn/engine';
import { AnnouncerQueue } from '../src/announcer/queue';

let n = 0;
const item = (ids: AnnounceId[], seat = 0, streak?: number, key = `k${++n}`) => ({ key, ids, seat, name: 'A', streak });

describe('hàng đợi lời bình', () => {
  it('bỏ sự kiện trùng mã, kể cả sau khi xóa hàng đợi (nối lại trận)', () => {
    const q = new AnnouncerQueue();
    expect(q.push(item(['first_kick'], 0, 1, 'm:1'))).toBe('show');
    expect(q.push(item(['first_kick'], 0, 1, 'm:1'))).toBe('duplicate');
    q.clear();
    expect(q.push(item(['first_kick'], 0, 1, 'm:1'))).toBe('duplicate');
  });
  it('danh hiệu ưu tiên cao làm băng chính, còn lại là dòng phụ', () => {
    const q = new AnnouncerQueue();
    q.push(item(['first_kick', 'triple_kick', 'revenge'], 0, 3));
    expect(q.current).toMatchObject({ main: 'triple_kick', subs: ['revenge', 'first_kick'] });
  });
  it('combo lên cấp của cùng người thì nâng cấp tại chỗ, giữ dòng phụ', () => {
    const q = new AnnouncerQueue();
    q.push(item(['double_kick', 'revenge'], 0, 2));
    expect(q.push(item(['triple_kick'], 0, 3))).toBe('upgrade');
    expect(q.current).toMatchObject({ main: 'triple_kick', subs: ['revenge'], rev: 1 });
    expect(q.pending).toBe(0);
  });
  it('phát lần lượt theo ưu tiên, không chồng; đầy thì bỏ cái ít quan trọng nhất', () => {
    const q = new AnnouncerQueue();
    q.push(item(['not_today']));
    for (const id of ['first_kick', 'wipeout', 'first_finish', 'revenge'] as AnnounceId[]) expect(q.push(item([id], 1))).toBe('queued');
    q.push(item(['shutdown'], 2));
    expect([q.next()?.main, q.next()?.main, q.next()?.main, q.next()?.main, q.next()]).toEqual(['wipeout', 'shutdown', 'first_finish', 'revenge', null]);
  });
  it('victory chen ngang ngay, thứ đang chờ thành dòng phụ', () => {
    const q = new AnnouncerQueue();
    q.push(item(['penta_kick'], 0, 5));
    q.push(item(['wipeout'], 1));
    expect(q.push(item(['victory'], 0))).toBe('upgrade');
    expect(q.current).toMatchObject({ main: 'victory', subs: ['wipeout'] });
    expect(q.pending).toBe(0);
  });
});
