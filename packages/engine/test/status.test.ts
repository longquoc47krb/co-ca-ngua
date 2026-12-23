import { describe, expect, it } from 'vitest';
import {
  apply, applyStatus, getMap, tileIndex, blockReason, createMatch, hasStatus, ITEMS, legalActions, movesFor, removeStatuses, ruleConfig,
  seatHasStatus, skillOption, statusAmount, STATUS_RULES, tickStatuses, type GameEvent, type ItemDef, type MatchState,
} from '../src';

function setup(): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 5, items: true, characters: { 0: 'c02', 1: 'c06' } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 }; // bỏ hồi chiêu ban đầu để thử riêng từng kỹ năng
  s.turn.seat = 0;
  s.itemTiles = [];
  s.energy = { 0: 100, 1: 100, 2: 100, 3: 100 }; // đủ năng lượng để thử vật phẩm, không phụ thuộc số khởi đầu trong dữ liệu cân bằng
  s.pieces[4].prog = 10; // quân 4,5 thuộc ghế 1
  s.pieces[5].prog = 20;
  s.pieces[0].prog = 3;
  return s;
}
const ev = (): GameEvent[] => [];
/** Đặt ghế `seat` vào pha đi quân với một viên xúc xắc `d`. */
function setMove(s: MatchState, seat: 0 | 1, d: number) {
  const roll = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
}
const def = (id: string, target: ItemDef['target'], effect: ItemDef['effects'][number]): ItemDef => ({
  id, name: id, description: 'thử', category: 'utility', rarity: 'common', tags: ['buff'], activation: { phase: 'pre_roll' }, target, effects: [effect], ai: { min: 99 }, presentation: { fx: 'bell', icon: 'x', fallback: '' },
});

describe('trạng thái hiệu ứng', () => {
  it('Chậm: nước đi ngắn hơn, cộng dồn có trần, hết hạn thì trả lại', () => {
    const s = setup();
    setMove(s, 1, 4);
    expect(s.turn.moves.some((m) => m.pieceId === 4)).toBe(true);
    const events = ev();
    expect(applyStatus(s, 4, 'slow', 1, undefined, events)).toBe(true);
    expect(statusAmount(s, 4, 'slow')).toBe(1);
    expect(applyStatus(s, 4, 'slow', 2, undefined, events)).toBe(true);
    expect(applyStatus(s, 4, 'slow', 2, undefined, events)).toBe(true);
    expect(statusAmount(s, 4, 'slow')).toBe(2); // trần maxAmount
    expect(s.effects.filter((e) => e.kind === 'slow')).toHaveLength(1);
    tickStatuses(s, 1, 'owner_turn_end', events);
    tickStatuses(s, 1, 'owner_turn_end', events);
    expect(hasStatus(s, 4, 'slow')).toBe(false);
    expect(events.some((e) => e.type === 'status_ended' && e.status === 'slow')).toBe(true);
  });

  it('Chậm làm xúc xắc nhỏ đi nhưng còn ít nhất 1 bước', () => {
    const s = setup();
    applyStatus(s, 4, 'slow', 3, 5, ev());
    setMove(s, 1, 3);
    // quân 4 ở prog 10: xúc xắc 3 bị trừ 2 → còn 1 bước
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(r.state.pieces[4].prog).toBe(11);
  });

  it('Câm lặng gắn vào chủ quân: khóa kỹ năng, không mất khi quân bị đá', () => {
    const s = setup();
    s.turn.seat = 1;
    s.skillOverrides = { ...s.skillOverrides, 1: 'skill.khien_men' };
    expect(skillOption(s)).not.toBeNull();
    applyStatus(s, 4, 'silence', 1, undefined, ev());
    expect(seatHasStatus(s, 1, 'silence')).toBe(true);
    expect(skillOption(s)).toBeNull();
    expect(legalActions(s, 1).some((a) => a.type === 'use_skill')).toBe(false);
    // quân neo bị đá về chuồng, câm lặng vẫn còn
    s.turn.seat = 0;
    s.pieces[0].prog = 6;
    const map = getMap(s.mapId);
    s.pieces[4].prog = (tileIndex(map, 0, 10) - tileIndex(map, 1, 0) + map.loopLength) % map.loopLength; // đúng ô quân 0 sắp tới
    setMove(s, 0, 4);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[4].prog).toBe(-1);
    expect(seatHasStatus(r.state, 1, 'silence')).toBe(true);
  });

  it('Miễn khống chế chặn khống chế; khiên chặn Ngủ', () => {
    const s = setup();
    applyStatus(s, 4, 'cc_immunity', 2, undefined, ev());
    expect(blockReason(s, 4, 'sleep')).toBe('immune');
    expect(blockReason(s, 4, 'slow')).toBe('immune');
    const events = ev();
    expect(applyStatus(s, 4, 'sleep', 1, undefined, events)).toBe(false);
    expect(events).toContainEqual({ type: 'status_blocked', pieceId: 4, status: 'sleep', reason: 'immune' });
    applyStatus(s, 5, 'shield', 1, undefined, ev());
    expect(blockReason(s, 5, 'sleep')).toBe('immune');
  });

  it('giảm dần: khống chế cứng liên tiếp lên cùng một ghế bị chặn trong cửa sổ, hết cửa sổ thì áp lại được', () => {
    const s = setup();
    expect(applyStatus(s, 4, 'sleep', 1, undefined, ev())).toBe(true);
    expect(blockReason(s, 5, 'sleep')).toBe('dr');
    expect(blockReason(s, 5, 'silence')).toBe('dr');
    expect(blockReason(s, 5, 'slow')).toBeNull(); // Chậm không phải khống chế cứng
    s.turnCount += STATUS_RULES.drWindowTurns + 1;
    expect(blockReason(s, 5, 'sleep')).toBeNull();
  });

  it('không khóa quá số quân cho phép cùng lúc', () => {
    const s = setup();
    for (const id of [4, 5, 6]) s.pieces[id].prog = 10 + id;
    for (const id of [4, 5]) { s.ccDr = {}; expect(applyStatus(s, id, 'sleep', 5, undefined, ev())).toBe(true); }
    s.ccDr = {};
    expect(STATUS_RULES.maxHardCcPerSeat).toBe(2);
    expect(blockReason(s, 6, 'sleep')).toBe('cap');
  });

  it('Cleanse gỡ hiệu ứng bất lợi, Dispel gỡ hiệu ứng có lợi, không lẫn nhau', () => {
    const s = setup();
    applyStatus(s, 4, 'slow', 3, undefined, ev());
    applyStatus(s, 4, 'shield', 3, undefined, ev());
    expect(removeStatuses(s, 4, 'dispel', ev())).toBe(1);
    expect(hasStatus(s, 4, 'shield')).toBe(false);
    expect(hasStatus(s, 4, 'slow')).toBe(true);
    expect(removeStatuses(s, 4, 'cleanse', ev())).toBe(1);
    expect(hasStatus(s, 4, 'slow')).toBe(false);
    expect(removeStatuses(s, 4, 'cleanse', ev())).toBe(0);
  });

  it('dùng qua vật phẩm: chỉ chọn được quân có thể gắn, đúng sự kiện, và lọc mục tiêu hợp lệ', () => {
    ITEMS['item.test_slow'] = def('item.test_slow', 'enemy_piece', { op: 'status', status: 'slow', turns: 2 });
    ITEMS['item.test_cleanse'] = def('item.test_cleanse', 'own_piece', { op: 'cleanse' });
    try {
      const s = setup();
      s.inventory[0] = ['item.test_slow'];
      const choices = legalActions(s, 0).filter((a) => a.type === 'use_item');
      expect(choices.map((a) => (a as { target: number }).target).sort()).toEqual([4, 5]);
      const r = apply(s, { type: 'use_item', slot: 0, target: 4 });
      expect(r.events).toContainEqual({ type: 'status_applied', seat: 1, pieceId: 4, status: 'slow', turns: 2, amount: 1 });
      // quân 4 đã chậm: không chọn lại được
      r.state.inventory[0] = ['item.test_slow'];
      expect(legalActions(r.state, 0).filter((a) => a.type === 'use_item').map((a) => (a as { target: number }).target)).toEqual([5]);

      // Cleanse chỉ chọn được quân mình đang có hiệu ứng bất lợi
      const t = setup();
      t.inventory[0] = ['item.test_cleanse'];
      expect(legalActions(t, 0).some((a) => a.type === 'use_item')).toBe(false);
      applyStatus(t, 0, 'slow', 2, undefined, ev());
      const c = apply(t, { type: 'use_item', slot: 0, target: 0 });
      expect(hasStatus(c.state, 0, 'slow')).toBe(false);
      expect(c.events.some((e) => e.type === 'status_ended' && e.status === 'slow')).toBe(true);
    } finally {
      delete ITEMS['item.test_slow'];
      delete ITEMS['item.test_cleanse'];
    }
  });
});
