import { describe, expect, it } from 'vitest';
import { ITEMS, SKILLS } from '@ccn/content';
import { RULE_PRESETS, apply, classesOf, createMatch, isHostile, itemOptions, mateOf, piecesIn, relationOf, seatsIn, targetsAllowed, type MatchState } from '../src';

const team = (extra: Partial<Parameters<typeof createMatch>[0]> = {}): MatchState =>
  createMatch({ seats: [0, 1, 2, 3], config: { ...RULE_PRESETS.nhanh, teams: true }, seed: 3, items: true, characters: { 0: 'c01', 1: 'c02', 2: 'c03', 3: 'c04' }, ...extra });
const ffa = () => createMatch({ seats: [0, 1, 2, 3], config: { ...RULE_PRESETS.nhanh }, seed: 3 });

describe('Target Resolver: lớp mục tiêu', () => {
  it('quan hệ theo ghế/teamId; FFA không có đồng minh', () => {
    const s = team();
    expect([0, 1, 2, 3].map((x) => relationOf(s, 0, x as 0))).toEqual(['self', 'enemy', 'ally', 'enemy']);
    expect(mateOf(s, 1)).toBe(3);
    const f = ffa();
    expect([1, 2, 3].every((x) => relationOf(f, 0, x as 1) === 'enemy')).toBe(true);
    expect(mateOf(f, 0)).toBeNull();
  });
  it('seatsIn / piecesIn theo lớp', () => {
    const s = team();
    expect(seatsIn(s, 0, 'SELF')).toEqual([0]);
    expect(seatsIn(s, 0, 'ALLY')).toEqual([2]);
    expect(seatsIn(s, 0, 'ALL_ALLIES')).toEqual([0, 2]);
    expect(seatsIn(s, 0, 'ENEMY')).toEqual([1, 3]);
    expect(seatsIn(s, 0, 'ALL_ENEMIES')).toEqual([1, 3]);
    expect(seatsIn(s, 0, 'BOARD')).toEqual([]);
    expect(piecesIn(s, 0, 'ALL_ENEMIES').every((p) => p.seat === 1 || p.seat === 3)).toBe(true);
    s.left.push(2);
    expect(seatsIn(s, 0, 'ALLY')).toEqual([]); // đồng đội đã bỏ cuộc
  });
  it('đồng đội bỏ cuộc không còn là mục tiêu và đối thủ đã về hạng cũng không (FFA)', () => {
    const f = ffa();
    f.ranking.push(1);
    expect(seatsIn(f, 0, 'ENEMY')).toEqual([2, 3]);
  });
});

describe('Target Resolver: phân loại dữ liệu', () => {
  const all = [...Object.values(SKILLS), ...Object.values(ITEMS)];
  it('mọi kỹ năng và vật phẩm đều có lớp mục tiêu', () => {
    for (const d of all) expect(classesOf(d).length, d.id).toBeGreaterThan(0);
  });
  it('chỉ vật phẩm hồi năng lượng được nhắm đồng đội (hỗ trợ có chủ đích)', () => {
    const ally = all.filter((d) => classesOf(d).some((c) => c === 'ALLY' || c === 'ALL_ALLIES')).map((d) => d.effects.map((e) => e.op).join(','));
    expect(ally.length).toBeGreaterThan(0);
    for (const ops of ally) expect(ops).toContain('energy_restore');
  });
  it('mọi kỹ năng/vật phẩm nhắm quân đối thủ đều là gây hại', () => {
    for (const d of all.filter((x) => x.target === 'enemy_piece' || x.target === 'swap' || x.target === 'chain')) expect(isHostile(d) || classesOf(d).includes('SELF'), d.id).toBe(true);
    for (const d of all.filter((x) => x.target === 'enemy_piece')) expect(isHostile(d), d.id).toBe(true);
  });
  it('kỹ năng diện rộng không có lớp ALLY', () => {
    for (const d of all.filter((x) => x.effects.some((e) => ['quake', 'chain_lightning', 'frost_field', 'root_zone', 'status_area', 'tide'].includes(e.op)))) {
      expect(classesOf(d), d.id).not.toContain('ALLY');
      expect(classesOf(d), d.id).not.toContain('ALL_ALLIES');
    }
  });
  it('targetClass khai báo trong dữ liệu được ưu tiên', () => {
    expect(classesOf({ target: 'self', effects: [], targetClass: ['ENEMY'] })).toEqual(['ENEMY']);
  });
});

describe('Target Resolver: kiểm tra phía engine/server', () => {
  it('từ chối hành động nhắm quân đồng đội dù máy khách gửi lên', () => {
    const s = team();
    const def = { target: 'enemy_piece', effects: [{ op: 'sleep' }] } as never;
    expect(targetsAllowed(s, 0, def, 8)).toBe(false); // quân đồng đội (ghế 2)
    expect(targetsAllowed(s, 0, def, 4)).toBe(true);  // quân đối thủ (ghế 1)
    expect(targetsAllowed(s, 0, def, 0)).toBe(false); // quân của mình
    expect(targetsAllowed(s, 0, { target: 'swap', effects: [{ op: 'swap' }] } as never, 0, 8)).toBe(false);
    expect(targetsAllowed(s, 0, { target: 'swap', effects: [{ op: 'swap' }] } as never, 0, 4)).toBe(true);
    expect(targetsAllowed(s, 0, { target: 'self', effects: [{ op: 'energy_restore' }] } as never, 2)).toBe(true); // đồng đội nhận năng lượng
    expect(targetsAllowed(s, 0, { target: 'self', effects: [{ op: 'energy_restore' }] } as never, 1)).toBe(false);
  });
  it('apply từ chối dùng vật phẩm gây hại nhắm đồng đội', () => {
    const id = Object.values(ITEMS).find((i) => i.target === 'enemy_piece' && i.effects.some((e) => e.op === 'status'))!.id;
    const s = team();
    // đặt quân đối thủ (ghế 1) và quân đồng đội (ghế 2) gần quân của ghế 0 để có mục tiêu hợp lệ
    s.pieces[0].prog = 10; s.pieces[4].prog = 14; s.pieces[8].prog = 14;
    s.turn = { ...s.turn, seat: 0 };
    s.inventory[0] = [id];
    s.energy[0] = 150;
    const opt = itemOptions(s)[0];
    expect(opt, 'cần có lựa chọn hợp lệ để thử').toBeDefined();
    expect(opt.targets).not.toContain(8);
    expect(() => apply(s, { type: 'use_item', slot: opt.slot, target: 8 })).toThrow();
  });
});
