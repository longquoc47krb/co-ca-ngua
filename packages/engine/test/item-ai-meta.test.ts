import { describe, expect, it } from 'vitest';
import { ENERGY, ITEMS } from '@ccn/content';
import { apply, chooseAction, createMatch, makeRng, ruleConfig, situation } from '../src';

describe('item tags & ai metadata', () => {
  it('mọi vật phẩm có tags và priority hợp lệ', () => {
    for (const it of Object.values(ITEMS)) {
      expect(it.tags.length, it.id).toBeGreaterThan(0);
      const p = it.ai.priority ?? 50;
      expect(p >= 0 && p <= 100, it.id).toBe(true);
    }
  });
  it('vật phẩm diện rộng/toàn cục có tag global hoặc aoe', () => {
    for (const it of Object.values(ITEMS)) {
      const all = it.effects.some((e) => (e as { all?: boolean }).all && e.op !== 'item_upgrade' && e.op !== 'item_duplicate'); // hai op này chỉ tác dụng trong túi mình
      if (all) expect(it.tags.includes('global'), it.id).toBe(true);
    }
  });
  it('situation: đầu trận là early, không ai dẫn hay bị đe dọa', () => {
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    expect(situation(s, 'early')).toBe(true);
    expect(situation(s, 'leading')).toBe(false);
    expect(situation(s, 'behind')).toBe(false);
    expect(situation(s, 'enemy_near_goal')).toBe(false);
    expect(situation(s, 'own_threatened')).toBe(false);
  });
  it('situation: đối thủ có quân gần đích thì enemy_near_goal và mình bị behind', () => {
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    const foe = s.pieces.find((p) => p.seat !== s.turn.seat)!;
    foe.prog = 40;
    expect(situation(s, 'enemy_near_goal')).toBe(true);
    expect(situation(s, 'behind')).toBe(true);
  });
});

describe('lượt thưởng và dùng trùng vật phẩm', () => {
  const setup = () => {
    for (const k of Object.keys(ENERGY.itemCost)) ENERGY.itemCost[k] = 0;
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    s.itemTiles = [];
    return s;
  };
  it('bỏ lượt khi không có nước đi vẫn giữ lượt thưởng của Sen Thời Gian', () => {
    let s = setup();
    const seat = s.turn.seat;
    s.inventory[seat] = ['item.time_lotus'];
    s.energy[seat] = 100;
    s = apply(s, { type: 'roll' }).state;
    s.turn = { ...s.turn, chain: 0, moves: [], legal: [] }; // giả lập: tung ra số không đi được
    expect(s.turn.seat).toBe(seat);
    s = apply(s, { type: 'use_item', slot: 0 }).state;
    const r = apply(s, { type: 'pass' });
    expect(r.events.some((e) => e.type === 'extra_turn')).toBe(true);
    expect(r.state.turn.seat).toBe(seat);
  });
  it('bot không dùng bản thứ hai của cùng vật phẩm trong một lượt', () => {
    const s = setup();
    const seat = s.turn.seat;
    s.inventory[seat] = ['item.time_lotus', 'item.time_lotus'];
    let state = apply(s, { type: 'roll' }).state;
    const rng = makeRng(1);
    let uses = 0;
    for (let i = 0; i < 6 && state.turn.seat === seat && state.turn.phase === 'MOVE'; i++) {
      const a = chooseAction(state, 'medium', rng);
      if (a.type === 'use_item') uses++;
      state = apply(state, a).state;
    }
    expect(uses).toBeLessThanOrEqual(1);
  });
});

describe('energyCost riêng', () => {
  it('energyCost ghi đè giá theo độ hiếm', async () => {
    const { itemEnergyCost } = await import('../src');
    expect(itemEnergyCost({ rarity: 'common', effects: [{ op: 'modify_die' }], energyCost: 25 })).toBe(25);
    expect(itemEnergyCost({ rarity: 'common', effects: [{ op: 'energy_restore' }] })).toBe(0);
    expect(itemEnergyCost(ITEMS['item.swap_jade'])).toBe(60);
  });
});

describe('Balance V29b: giới hạn và sửa cơ chế', () => {
  const fresh = () => {
    for (const k of Object.keys(ENERGY.itemCost)) ENERGY.itemCost[k] = 0;
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    s.itemTiles = []; s.energy = { 0: 150, 1: 150, 2: 0, 3: 0 };
    return s;
  };
  it('Hộp Song Sinh không tự nhân bản và mỗi loại chỉ thêm một bản', () => {
    const s = fresh(); const seat = s.turn.seat;
    s.inventory[seat] = ['item.twin_box', 'item.twin_box', 'item.phu_hat_lui'];
    const after = apply(s, { type: 'use_item', slot: 0 }).state;
    expect(after.inventory[seat].filter((x) => x === 'item.twin_box').length).toBe(1);
    expect(after.inventory[seat].filter((x) => x === 'item.phu_hat_lui').length).toBe(2);
  });
  it('usesPerMatch: Đi Ngược chỉ dùng được một lần mỗi trận', async () => {
    const { itemOptions } = await import('../src/rules');
    const s = fresh(); const seat = s.turn.seat;
    s.itemUses = { [seat]: { 'item.phu_song_nguoc': 1 } };
    s.inventory[seat] = ['item.phu_song_nguoc'];
    const rolled = apply(s, { type: 'roll' }).state;
    if (rolled.turn.seat === seat && rolled.turn.phase === 'MOVE') expect(itemOptions(rolled).length).toBe(0);
  });
  it('Dép Gió dùng trước khi tung', async () => {
    const { itemOptions } = await import('../src/rules');
    const s = fresh(); const seat = s.turn.seat;
    s.inventory[seat] = ['item.wind_sandal'];
    expect(itemOptions(s).length).toBe(0); // chưa có quân trên đường chạy thì vô ích
    s.pieces.find((p) => p.seat === seat)!.prog = 5;
    expect(itemOptions(s).some((o) => o.item.id === 'item.wind_sandal')).toBe(true);
  });
});

describe('Đi Ngược lùi tối đa 3 ô', () => {
  it('tung 5 thì chỉ lùi 3', () => {
    for (const k of Object.keys(ENERGY.itemCost)) ENERGY.itemCost[k] = 0;
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    s.itemTiles = []; s.energy = { 0: 150, 1: 150, 2: 0, 3: 0 };
    const seat = s.turn.seat;
    const piece = s.pieces.find((p) => p.seat === seat)!;
    piece.prog = 20;
    s.inventory[seat] = ['item.phu_song_nguoc'];
    let st = apply(s, { type: 'roll' }).state;
    st.turn = { ...st.turn, dice: [5], natural: [5] };
    st.turn.moves = [{ pieceId: piece.id, die: 0 } as never]; st.turn.legal = [piece.id];
    st = apply(st, { type: 'use_item', slot: 0 }).state;
    expect(st.turn.dice).toEqual([3]);
    expect(st.turn.reverse).toBe(true);
  });
});

describe('bot giữ năng lượng cho món ưu tiên cao', () => {
  it('không tiêu năng lượng vào Tung Lại khi cần để dành cho Ngọc Hoán Vị', async () => {
    const { itemEnergyCost } = await import('../src');
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    s.itemTiles = [];
    const seat = s.turn.seat;
    const cost = itemEnergyCost(ITEMS['item.swap_jade']);
    s.energy[seat] = cost + 5; // đủ cho Ngọc Hoán Vị, không đủ cho cả hai
    s.inventory[seat] = ['item.phu_gieo_lai', 'item.swap_jade'];
    let st = apply(s, { type: 'roll' }).state;
    const rng = makeRng(1);
    for (let i = 0; i < 4 && st.turn.seat === seat && st.turn.phase === 'MOVE'; i++) {
      const a = chooseAction(st, 'medium', rng);
      if (a.type === 'use_item') expect(st.inventory[seat][a.slot]).not.toBe('item.phu_gieo_lai');
      st = apply(st, a).state;
    }
  });
});

describe('bot dùng các món trước đây bỏ qua', () => {
  it('có bẫy đối thủ trên bàn thì dùng Cần Dò Mạch', () => {
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    s.itemTiles = [];
    const seat = s.turn.seat;
    s.energy[seat] = 100;
    s.inventory[seat] = ['item.dowsing_rod'];
    s.pieces.find((p) => p.seat === seat)!.prog = 3;
    const foe = (1 - seat) as 0 | 1;
    s.traps.push({ tile: 30, owner: foe } as never);
    const a = chooseAction(s, 'medium', makeRng(1));
    expect(a.type).toBe('use_item');
  });
  it('không có bẫy thì không phí Cần Dò Mạch', () => {
    const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: 1, items: true });
    s.itemTiles = [];
    const seat = s.turn.seat;
    s.energy[seat] = 100;
    s.inventory[seat] = ['item.dowsing_rod'];
    expect(chooseAction(s, 'medium', makeRng(1)).type).not.toBe('use_item');
  });
});
