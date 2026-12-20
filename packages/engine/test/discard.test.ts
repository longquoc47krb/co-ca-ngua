import { describe, expect, it } from 'vitest';
import { apply, createMatch, filterEvents, RULE_PRESETS, validateAction } from '../src';

describe('bỏ vật phẩm', () => {
  it('bỏ đúng ô, không tốn năng lượng, người khác không biết là món gì', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, items: true });
    s.turn.seat = 0;
    s.inventory[0] = ['item.phu_khien_men', 'item.flying_carpet'];
    const r = apply(s, { type: 'discard_item', slot: 0 });
    expect(r.state.inventory[0]).toEqual(['item.flying_carpet']);
    expect(r.state.energy[0]).toBe(s.energy[0]);
    expect(filterEvents(r.events, 1)[0]).toMatchObject({ type: 'item_changed', kind: 'discard', itemId: null });
    expect(() => validateAction(r.state, 0, { type: 'discard_item', slot: 3 })).toThrow();
  });
});
