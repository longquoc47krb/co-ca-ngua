import { describe, expect, it } from 'vitest';
import { apply, createMatch, ENERGY, energyCap, SKILLS, getMap, hasStatus, statusAmount, itemOptions, ITEMS, levelForCaptures, levelOf, movablePieces, movesFor, ruleConfig, tileIndex, type MatchState, type Seat } from '../src';

const map = () => getMap('san-dinh');
const sameTile = (seat: Seat, q: number) => (((map().players[0].spawnIndex + q - map().players[seat].spawnIndex) % 48) + 48) % 48; // prog của `seat` trên cùng ô với quân ghế 0 ở prog q

function base(item?: string): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 5, items: true, characters: { 0: 'c02', 1: 'c06' } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
  s.turn.seat = 0;
  s.itemTiles = [];
  s.pieces[0].prog = 5; s.pieces[4].prog = sameTile(1, 16); s.pieces[5].prog = sameTile(1, 18);
  s.energy[0] = 100;
  s.inventory[0] = item ? [item] : [];
  return s;
}
const use = (s: MatchState, target?: number, target2?: number) => apply(s, { type: 'use_item', slot: 0, target, target2 });
function move(s: MatchState, seat: Seat, dice: number) {
  const roll = { dice: [dice], natural: [dice] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, moves, chain: 0, legal: movablePieces(s, seat, dice) };
}

describe('cấp độ theo số quân đá', () => {
  it('mốc 2/4/7/10 quân; mỗi cấp nâng trần thêm `capPerLevel`', () => {
    expect([0, 1, 2, 3, 4, 6, 7, 9, 10, 40].map(levelForCaptures)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    const s = base();
    s.stats[0].captures = 7;
    expect(levelOf(s, 0)).toBe(3);
    expect(energyCap(s, 0)).toBe(ENERGY.max + 3 * ENERGY.levels.capPerLevel);
  });

  it('đá quân thứ 2 thì lên cấp 1, nâng trần và được hồi đúng phần trần mới', () => {
    const s = base();
    s.stats[0].captures = 1;
    s.energy[0] = 50;
    s.pieces[0].prog = 5;
    s.pieces[1].prog = 60; // ghế đá đang dẫn đầu nên không có thưởng đá người dẫn đầu
    s.pieces[4].prog = sameTile(1, 9);
    move(s, 0, 4);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events).toContainEqual({ type: 'level_up', seat: 0, level: 1, cap: ENERGY.max + ENERGY.levels.capPerLevel, gain: [SKILLS['skill.earthquake'].levels![0].text] });
    expect(r.state.energy[0]).toBe(50 + ENERGY.gain.capture[0] + ENERGY.levels.capPerLevel);
  });

  it('trần năng lượng tăng theo cấp: vượt trần cơ bản được, không vượt trần mới', () => {
    const s = base();
    s.stats[0].captures = 2;
    s.energy[0] = ENERGY.max + ENERGY.levels.capPerLevel - 5;
    s.pieces[4].prog = sameTile(1, 9);
    move(s, 0, 4);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.energy[0]).toBe(ENERGY.max + ENERGY.levels.capPerLevel);
  });
});

describe('vật phẩm mới (A25) còn giữ lại', () => {
  it('mỗi cơ chế chỉ có tối đa 2 vật phẩm, và hai vật phẩm cùng cơ chế khác phạm vi', () => {
    const byOp: Record<string, string[]> = {};
    for (const it of Object.values(ITEMS)) {
      const key = it.effects.map((e) => (e.op === 'status' ? `status:${e.status}` : e.op)).join('+');
      byOp[key] = [...(byOp[key] ?? []), it.id];
    }
    for (const [op, ids] of Object.entries(byOp)) expect(ids.length, `${op}: ${ids.join(', ')}`).toBeLessThanOrEqual(2);
    // trong mỗi cặp cùng cơ chế, hai vật phẩm phải khác tham số phạm vi (mục tiêu hoặc thông số)
    for (const ids of Object.values(byOp).filter((x) => x.length === 2)) {
      const [a, b] = ids.map((id) => ITEMS[id]);
      expect(JSON.stringify([a.target, a.effects]), ids.join(' / ')).not.toBe(JSON.stringify([b.target, b.effects]));
    }
  });

  it('Đồng Hồ Cát chỉ dùng khi kỹ năng đang hồi chiêu, giảm 2 lượt', () => {
    const s = base('item.hourglass');
    expect(itemOptions(s)).toEqual([]);
    s.cooldowns[0] = 5;
    expect(use(s).state.cooldowns[0]).toBe(3);
  });

  it('Sen Thời Gian cho thêm một lượt tung sau lượt này', () => {
    const s = base('item.time_lotus');
    move(s, 0, 3);
    expect(use(s).state.turn.bonus).toBe(true);
  });

  it('La Bàn +2 điểm xúc xắc', () => {
    const b = base('item.compass'); move(b, 0, 3);
    expect(use(b).state.turn.dice).toEqual([5]);
  });

  it('Trống Sấm làm Chậm quân được chọn và quân đối thủ quanh nó, không đụng quân mình', () => {
    const r = use(base('item.thunder_drum'), 4);
    expect(hasStatus(r.state, 4, 'slow')).toBe(true);
    expect(hasStatus(r.state, 5, 'slow')).toBe(true);
    expect(hasStatus(r.state, 0, 'slow')).toBe(false);
  });

  it('Bom Khói: quân ẩn mình không bị chọn làm mục tiêu', () => {
    const s = base('item.phu_hat_lui');
    s.pieces[0].prog = 20;
    expect(itemOptions(s)[0].targets).toContain(5);
    s.effects.push({ kind: 'stealth', pieceId: 5, turns: 2 });
    expect(itemOptions(s)[0]?.targets ?? []).not.toContain(5);
  });

  it('Lông Phượng: bị đá thì về ô xuất phát thay vì về chuồng, rồi hết hiệu lực', () => {
    const s = base();
    s.pieces[4].prog = sameTile(1, 9);
    s.effects.push({ kind: 'revive', pieceId: 4, turns: 3 });
    move(s, 0, 4);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[4].prog).toBe(0);
    expect(hasStatus(r.state, 4, 'revive')).toBe(false);
    expect(r.events.some((e) => e.type === 'captured')).toBe(false);
  });

  it('Gương Phản Chiếu dội hiệu ứng bất lợi về quân của kẻ tung, rồi vỡ', () => {
    const s = base('item.gong_nang');
    s.pieces[0].prog = 20;
    s.effects.push({ kind: 'reflect', pieceId: 4, turns: 2 });
    const r = use(s, 4);
    expect(hasStatus(r.state, 4, 'slow')).toBe(false);
    expect(hasStatus(r.state, 4, 'reflect')).toBe(false);
    expect(hasStatus(r.state, 0, 'slow')).toBe(true);
  });

  it('Thiên Ấn làm Ngủ và Chậm nặng', () => {
    const h = base('item.heaven_seal'); h.pieces[4].prog = 20;
    const a = use(h, 4).state;
    expect(hasStatus(a, 4, 'sleep')).toBe(true);
    expect(statusAmount(a, 4, 'slow')).toBe(2);
  });

  it('Đồng Xu May Mắn tung lại nhưng không bao giờ tệ hơn kết quả cũ', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed, items: true, characters: { 0: 'c02', 1: 'c06' } });
      s.turn.seat = 0; s.itemTiles = []; s.energy[0] = 100;
      s.pieces[0].prog = 5; s.inventory[0] = ['item.lucky_coin'];
      move(s, 0, 2);
      const sum = (use(s).state.turn.natural ?? [0]).reduce((a, b) => a + b, 0);
      expect(sum).toBeGreaterThanOrEqual(2);
    }
  });

  it('Ngọc Hoán Vị đổi chỗ trong 24 ô', () => {
    expect(itemOptions(base('item.swap_jade'))).toHaveLength(1);
  });
});
