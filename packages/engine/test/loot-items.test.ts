import { describe, expect, it } from 'vitest';
import { apply, createMatch, getMap, victimsAt, drawChoices, ENERGY, hasStatus, ITEMS, ITEM_CONFIG, legalActions, ruleConfig, seatHasStatus, skillOption, statusAmount, type MatchState } from '../src';

function setup(item: string): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 5, items: true, characters: { 0: 'c02', 1: 'c06' } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 }; // bỏ hồi chiêu ban đầu để thử riêng từng kỹ năng
  s.turn.seat = 0;
  s.itemTiles = [];
  s.pieces[0].prog = 5; s.pieces[4].prog = 12; s.pieces[5].prog = 20;
  s.inventory[0] = [item];
  s.energy = { 0: 100, 1: 100, 2: 100, 3: 100 }; // đủ năng lượng để thử vật phẩm, không phụ thuộc số khởi đầu trong dữ liệu cân bằng
  return s;
}
const use = (s: MatchState, target?: number) => apply(s, { type: 'use_item', slot: 0, target });

describe('ô ra quân an toàn', () => {
  it('quân đứng ở ô ra quân của chính mình không bị đá; đứng ở ô ra quân của người khác thì vẫn bị đá', () => {
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 5 });
    const map = getMap(s.mapId);
    const L = map.loopLength;
    const spawn0 = map.players[0].spawnIndex, spawn1 = map.players[1].spawnIndex;
    const progOf = (seat: 0 | 1, tile: number) => (tile - map.players[seat].spawnIndex + L) % L;
    s.pieces[4].prog = 0; // ghế 1 ở ô ra quân của chính nó
    expect(victimsAt(s, 0, progOf(0, spawn1))).toEqual([]);
    s.pieces[4].prog = progOf(1, spawn0); // ghế 1 đứng ở ô ra quân của ghế 0
    expect(victimsAt(s, 0, 0).map((p) => p.id)).toEqual([4]);
  });
});

describe('vật phẩm theo nhóm và độ hiếm', () => {
  it('mọi vật phẩm có nhóm, độ hiếm hợp lệ và trọng số bốc', () => {
    for (const item of Object.values(ITEMS)) expect(['common', 'uncommon', 'rare', 'epic', 'legendary']).toContain(item.rarity);
    const cats = new Set(Object.values(ITEMS).map((i) => i.category));
    for (const c of ['attack', 'defense', 'mobility', 'control', 'utility', 'special']) expect(cats).toContain(c);
    expect(Object.keys(ITEMS).length).toBeGreaterThanOrEqual(19);
  });

  it('Gông Nặng làm quân đối thủ Chậm 2', () => {
    expect(statusAmount(use(setup('item.gong_nang'), 4).state, 4, 'slow')).toBe(2);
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

  it('Sóng Thần đẩy lùi 7 ô', () => {
    const s = setup('item.song_than');
    s.pieces[4].prog = 30;
    expect(use(s, 4).state.pieces[4].prog).toBe(23);
  });

  it('dùng liên tiếp nhiều vật phẩm trong cùng một lượt', () => {
    const s = setup('item.phu_khien_men');
    s.energy[0] = ENERGY.max;
    s.inventory[0] = ['item.phu_khien_men', 'item.binh_nang_luong'];
    s.energy[0] = 50;
    const first = apply(s, { type: 'use_item', slot: 0, target: 0 });
    expect(first.state.turn.seat).toBe(0);
    expect(legalActions(first.state, 0).some((a) => a.type === 'use_item')).toBe(true); // vật phẩm thứ hai vẫn dùng được
    const second = apply(first.state, { type: 'use_item', slot: 0 });
    expect(second.state.inventory[0]).toEqual([]);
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
