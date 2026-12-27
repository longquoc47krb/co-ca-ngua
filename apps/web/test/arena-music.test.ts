import { describe, expect, it } from 'vitest';
import { ARENAS } from '@ccn/engine';
import { musicPackOf } from '../src/arena';

describe('nhạc riêng từng bản đồ', () => {
  it('mỗi bản đồ khai gói nhạc audio.music_<tên>', () => {
    for (const a of Object.values(ARENAS)) expect(a.music, a.id).toMatch(/^audio\.music_[a-z_]+$/);
    expect(new Set(Object.values(ARENAS).map((a) => a.music)).size).toBe(Object.keys(ARENAS).length);
  });
  it('id lạ hoặc thiếu thì dùng gói của bản đồ mặc định', () => {
    expect(musicPackOf('xuan-phu-quy')).toBe('audio.music_xuan_phu_quy');
    expect(musicPackOf('khong-co')).toBe(musicPackOf(undefined));
  });
});
