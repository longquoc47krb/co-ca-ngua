import { describe, expect, it } from 'vitest';
import { ITEMS } from '@ccn/content';
import { chooseAction, createMatch, makeRng, RULE_PRESETS, validateAction, type MatchState } from '../src';

function setup(item: string, patch?: (s: MatchState) => void): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 3, items: true });
  s.itemTiles = [];
  s.energy = { 0: 100, 1: 100, 2: 0, 3: 0 };
  s.turn.seat = 0;
  s.inventory[0] = [item, 'item.spy_glass', 'item.oracle_eye'];
  s.inventory[1] = ['item.spy_glass', 'item.oracle_eye'];
  s.pieces[0].prog = 10; // quân của ghế 0 đã ra quân
  s.pieces[4].prog = 5; // và có quân đối thủ trên bàn để làm mục tiêu
  patch?.(s);
  return s;
}
const used = (s: MatchState) => { const a = chooseAction(s, 'medium', makeRng(1)); validateAction(s, 0, a); return a.type === 'use_item' ? s.inventory[0][a.slot] : null; };

describe('máy biết dùng vật phẩm cơ chế mới', () => {
  it('cướp vật phẩm khi đối thủ có đồ và túi còn chỗ', () => expect(used(setup('item.hook_rope'))).toBe('item.hook_rope'));
  it('không cướp khi đối thủ không có đồ', () => expect(used(setup('item.hook_rope', (s) => { s.inventory[1] = []; }))).toBeNull());
  it('hút năng lượng khi đối thủ còn nhiều năng lượng, không khi cạn', () => {
    expect(used(setup('item.spirit_leech'))).toBe('item.spirit_leech');
    // túi chỉ có món đang thử: Kính Soi (có sẵn trong túi mẫu) cũng được máy dùng khi túi đối thủ có đồ đáng sợ
    expect(used(setup('item.spirit_leech', (s) => { s.energy[1] = 5; s.inventory[0] = ['item.spirit_leech']; }))).toBeNull();
  });
  it('nâng cấp vật phẩm chỉ khi trong túi còn món khác', () => {
    expect(used(setup('item.whetstone'))).toBe('item.whetstone');
    expect(used(setup('item.whetstone', (s) => { s.inventory[0] = ['item.whetstone']; }))).toBeNull();
  });
  it('Cần Dò Mạch chỉ dùng khi có bẫy của đối thủ', () => {
    expect(used(setup('item.dowsing_rod', (s) => { s.inventory[0] = ['item.dowsing_rod']; }))).toBeNull();
    expect(used(setup('item.dowsing_rod', (s) => { s.traps.push({ owner: 1, tile: 5 } as never); }))).toBe('item.dowsing_rod');
  });
  it('mọi hành động máy chọn đều hợp lệ trên mọi vật phẩm', () => {
    for (const id of Object.keys(ITEMS)) {
      const s = setup(id);
      expect(() => validateAction(s, 0, chooseAction(s, 'hard', makeRng(2)))).not.toThrow();
    }
  });
});
