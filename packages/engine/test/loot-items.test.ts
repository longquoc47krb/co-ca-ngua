import { describe, expect, it } from 'vitest';
import { apply, createMatch, drawChoices, ENERGY, hasStatus, ITEMS, ITEM_CONFIG, legalActions, ruleConfig, seatHasStatus, skillOption, statusAmount, type MatchState } from '../src';

function setup(item: string): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 5, items: true, characters: { 0: 'c02', 1: 'c06' } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 }; // bỏ hồi chiêu ban đầu để thử riêng từng kỹ năng
  s.turn.seat = 0;
  s.itemTiles = [];
  s.pieces[0].prog = 5; s.pieces[4].prog = 12; s.pieces[5].prog = 20;
  s.inventory[0] = [item];
  s.energy[0] = 100;
  return s;
}
const use = (s: MatchState, target?: number) => apply(s, { type: 'use_item', slot: 0, target });

describe('vật phẩm theo nhóm và độ hiếm', () => {
  it('mọi vật phẩm có nhóm, độ hiếm hợp lệ và trọng số bốc', () => {
    for (const item of Object.values(ITEMS)) expect(['common', 'uncommon', 'rare', 'epic', 'legendary']).toContain(item.rarity);
    const cats = new Set(Object.values(ITEMS).map((i) => i.category));
    for (const c of ['attack', 'defense', 'mobility', 'control', 'utility', 'special']) expect(cats).toContain(c);
    expect(Object.keys(ITEMS).length).toBeGreaterThanOrEqual(19);
  });

  it('Dây Trói Chân và Gông Nặng làm quân đối thủ chậm, Gông Nặng mạnh hơn', () => {
    const a = use(setup('item.day_troi_chan'), 4).state;
    expect(statusAmount(a, 4, 'slow')).toBe(1);
    const b = use(setup('item.gong_nang'), 4).state;
    expect(statusAmount(b, 4, 'slow')).toBe(2);
  });

  it('Khóa Miệng khóa kỹ năng của chủ quân, không khóa vật phẩm', () => {
    const r = use(setup('item.khoa_mieng'), 4);
    expect(seatHasStatus(r.state, 1, 'silence')).toBe(true);
    r.state.turn.seat = 1; // tới lượt ghế 1: kỹ năng bị khóa
    expect(skillOption(r.state)).toBeNull();
  });

  it('Áo Giáp Vàng chặn khống chế; Búa Phá Khiên gỡ nó', () => {
    const s = setup('item.ao_giap_vang');
    s.turn.seat = 1; s.inventory[1] = ['item.ao_giap_vang']; s.inventory[0] = ['item.bua_pha_khien'];
    const r = apply(s, { type: 'use_item', slot: 0, target: 4 });
    expect(hasStatus(r.state, 4, 'cc_immunity')).toBe(true);
    r.state.turn.seat = 0;
    r.state.turn.itemUsed = false;
    expect(legalActions(r.state, 0).some((a) => a.type === 'use_item' && a.target === 4)).toBe(true); // Búa chọn được quân có miễn khống chế
    const d = apply(r.state, { type: 'use_item', slot: 0, target: 4 });
    expect(hasStatus(d.state, 4, 'cc_immunity')).toBe(false);
  });

  it('Bùa Thanh Tẩy chỉ chọn được quân đang bị hiệu ứng bất lợi', () => {
    const s = setup('item.bua_thanh_tay');
    expect(legalActions(s, 0).some((a) => a.type === 'use_item')).toBe(false);
    s.effects.push({ kind: 'slow', pieceId: 0, turns: 2, amount: 1 });
    const r = use(s, 0);
    expect(hasStatus(r.state, 0, 'slow')).toBe(false);
  });

  it('Khiên Dày che 2 vòng; Sóng Thần đẩy lùi 8 ô', () => {
    expect(use(setup('item.khien_day'), 0).state.effects.find((e) => e.kind === 'shield')?.turns).toBe(2);
    const s = setup('item.song_than');
    s.pieces[4].prog = 30;
    expect(use(s, 4).state.pieces[4].prog).toBe(22);
  });

  it('Bình Năng Lượng hồi năng lượng, không dùng được khi đã đầy', () => {
    const s = setup('item.binh_nang_luong');
    s.energy[0] = 20;
    const r = apply(s, { type: 'use_item', slot: 0 });
    expect(r.state.energy[0]).toBe(50);
    expect(r.events).toContainEqual({ type: 'energy', seat: 0, amount: 30, total: 50, reason: 'item' });
    s.energy[0] = ENERGY.max;
    expect(legalActions(s, 0).some((a) => a.type === 'use_item')).toBe(false);
  });

  it('Giày Thần Tốc cộng 2 vào xúc xắc', () => {
    const s = setup('item.giay_than_toc');
    s.turn = { ...s.turn, phase: 'MOVE', dice: [3], natural: [3], moves: [{ pieceId: 0 }], legal: [0] };
    expect(use(s).state.turn.dice).toEqual([5]);
  });

  it('độ hiếm: ba lựa chọn khác nhau, thường nhiều hơn huyền thoại', () => {
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 3, items: true });
    const counts: Record<string, number> = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 };
    for (let i = 0; i < 2000; i++) {
      const ch = drawChoices(s, 0);
      expect(ch).toHaveLength(ITEM_CONFIG.draft.choiceCount);
      expect(new Set(ch).size).toBe(ch.length);
      for (const id of ch) counts[ITEMS[id].rarity] += 1;
    }
    expect(counts.common).toBeGreaterThan(counts.epic);
    expect(counts.legendary).toBeLessThan(counts.common);
  });
});
