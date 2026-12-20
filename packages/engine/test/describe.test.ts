import { describe, expect, it } from 'vitest';
import { SKILLS, ITEMS, describeEffect, type GameEvent } from '../src';

const label = (id: number) => `quân #${id}`;

describe('describeEffect', () => {
  it('đẩy lùi: nêu quân bị đẩy và số ô thật', () => {
    const e: GameEvent[] = [{ type: 'pushed', seat: 1, pieceId: 5, from: 20, to: 16, path: [19, 18, 17, 16] }];
    expect(describeEffect(SKILLS['skill.hat_lui'], e, label)).toEqual({ text: 'Quân #5 bị đẩy lùi 4 ô', pieceIds: [5] });
  });
  it('khiên: nêu số vòng lấy từ dữ liệu kỹ năng', () => {
    const r = describeEffect(SKILLS['skill.khien_men'], [{ type: 'shielded', seat: 0, pieceId: 2 }], label);
    expect(r).toEqual({ text: 'Quân #2 không bị đá trong 1 vòng', pieceIds: [2] });
  });
  it('đổi số xúc xắc, không có quân bị ảnh hưởng', () => {
    const r = describeEffect(SKILLS['skill.thuc_ngua'], [{ type: 'die_changed', seat: 0, from: [3], to: [4] }], label);
    expect(r).toEqual({ text: 'Xúc xắc 3 thành 4', pieceIds: [] });
  });
  it('ngủ, đổi chỗ, bẫy', () => {
    expect(describeEffect(SKILLS['skill.dong_bang'], [{ type: 'slept', seat: 1, pieceId: 7 }], label).text).toBe('Quân #7 không đi được trong lượt kế');
    const sw = describeEffect(SKILLS['skill.ao_lua'], [{ type: 'swapped', seat: 0, pieceId: 1, from: 5, to: 9, otherId: 8, otherFrom: 9, otherTo: 5 }], label);
    expect(sw).toEqual({ text: 'Quân #1 đổi chỗ với quân #8', pieceIds: [1, 8] });
    expect(describeEffect(SKILLS['skill.re_cuon'], [{ type: 'trap_placed', seat: 0, tile: 12 }], label).text).toMatch(/^Giấu bẫy, ai đi qua hoặc dừng ở đó bị lùi 4 ô/);
  });
  it('không có sự kiện riêng thì dùng mô tả chung, bỏ tiền tố pha', () => {
    const r = describeEffect(ITEMS['item.phu_song_nguoc'], [], label);
    expect(r.text).toMatch(/^Nước này đi lùi đúng số vừa tung, đá được quân phía sau/);
    expect(r.pieceIds).toEqual([]);
  });
  it('vật phẩm bí mật (không biết là gì)', () => {
    expect(describeEffect(undefined, [], label).text).toBe('Dùng một vật phẩm bí mật');
  });
});
