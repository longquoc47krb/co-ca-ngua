import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_RULES, CHARACTERS, MAPS, RULE_PRESETS, SKILLS, THEMES, findOutfit, pieceSources, seatLooks } from '../src';
import { characterSchema, itemRulesSchema, itemSchema, mapSchema, ruleSchema, skillSchema, themeSchema } from '../src/schema';

describe('content pack', () => {
  it('mọi bản đồ, luật, theme đúng schema', () => {
    for (const m of Object.values(MAPS)) mapSchema.parse(m);
    for (const r of Object.values(RULE_PRESETS)) ruleSchema.parse(r);
    for (const t of Object.values(THEMES)) themeSchema.parse(t);
  });

  it('nhân vật và kỹ năng đúng schema, tham chiếu khớp nhau', () => {
    for (const [id, s] of Object.entries(SKILLS)) expect(skillSchema.parse(s).id).toBe(id);
    for (const [id, c] of Object.entries(CHARACTERS)) {
      expect(characterSchema.parse(c).id).toBe(id);
      expect(SKILLS).toHaveProperty([c.skill]);
    }
  });

  it('vật phẩm đúng schema', () => {
    itemRulesSchema.parse(ITEM_RULES);
    for (const [id, item] of Object.entries(ITEMS)) expect(itemSchema.parse(item).id).toBe(id);
  });

  it('mọi Asset ID trong theme đều đã có asset request', () => {
    const { requests } = JSON.parse(readFileSync(new URL('../../../docs/assets/ASSET_REQUESTS.json', import.meta.url), 'utf8'));
    const known = new Set(requests.map((r: { id: string }) => r.id));
    for (const t of Object.values(THEMES)) for (const id of [...Object.values(t.assets), ...Object.values(t.fx)]) expect(known).toContain(id);
    // hiệu ứng khai trong kỹ năng / vật phẩm phải có chỗ cho spritesheet
    for (const def of [...Object.values(SKILLS), ...Object.values(ITEMS)]) expect(Object.keys(THEMES['san-dinh'].fx)).toContain(def.presentation.fx);
    for (const c of Object.values(CHARACTERS)) for (const id of Object.values(c.assets)) expect(known).toContain(id);
    for (const t of Object.values(THEMES)) for (const o of t.outfits) expect(known).toContain(o.asset);
  });

  it('áo khoác: mã không trùng, mã thiếu hoặc lạ dùng ngựa mặc định màu ghế', () => {
    const theme = THEMES['san-dinh'];
    expect(new Set(theme.outfits.map((o) => o.id)).size).toBe(10);
    for (const s of theme.seats) expect(findOutfit(theme, s.coat)).toBeDefined();
    for (const outfit of [undefined, '', 'khong_co']) {
      const look = seatLooks(theme, [{ seat: 2, outfit }])[2];
      expect(look).toEqual({ color: theme.seats[2].color, name: theme.seats[2].name, ink: theme.seats[2].patternInk });
      expect(pieceSources(theme, look)).toEqual([{ asset: theme.assets.piece, color: theme.seats[2].color, face: theme.baseFace }]);
    }
  });

  it('màu người chơi theo áo đã chọn', () => {
    const theme = THEMES['san-dinh'];
    const look = seatLooks(theme, [{ seat: 0, outfit: 'pink' }])[0];
    expect(look).toMatchObject({ color: '#FF72B0', name: 'Hồng', outfit: 'pink' });
    expect(pieceSources(theme, look).map((s) => s.color)).toEqual(['#FF72B0', '#FF72B0']);
  });

  it('không hai ghế nào trùng màu', () => {
    const theme = THEMES['san-dinh'];
    // ghế Đỏ mặc áo vàng → ghế Vàng nhường, lấy màu gốc còn trống
    const looks = seatLooks(theme, [{ seat: 0, outfit: 'yellow' }, { seat: 2 }, { seat: 1, outfit: 'yellow' }]);
    expect(looks[0].name).toBe('Vàng');
    expect(looks[2].color).not.toBe(theme.seats[2].color);
    expect(new Set(looks.map((l) => l.color)).size).toBe(4);
  });
});
