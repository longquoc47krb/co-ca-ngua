import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_RULES, CHARACTERS, MAPS, RULE_PRESETS, SKILLS, THEMES, findOutfit, pieceSources } from '../src';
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
    for (const t of Object.values(THEMES)) for (const id of Object.values(t.assets)) expect(known).toContain(id);
    for (const c of Object.values(CHARACTERS)) for (const id of Object.values(c.assets)) expect(known).toContain(id);
    for (const t of Object.values(THEMES)) for (const o of t.outfits) expect(known).toContain(o.asset);
  });

  it('áo khoác: mã không trùng, mã thiếu hoặc lạ dùng ngựa mặc định màu ghế', () => {
    const theme = THEMES['san-dinh'];
    expect(new Set(theme.outfits.map((o) => o.id)).size).toBe(10);
    const base = { asset: theme.assets.piece, color: theme.seats[2].color };
    for (const id of [undefined, '', 'khong_co']) {
      expect(findOutfit(theme, id)).toBeUndefined();
      expect(pieceSources(theme, 2, undefined, id)).toEqual([base]);
    }
  });

  it('áo khoác tô màu áo, không tô màu ghế; sprite nhân vật được ưu tiên', () => {
    const theme = THEMES['san-dinh'];
    const coat = { asset: 'piece.horse.courier_yellow', color: '#FFCE00' };
    const base = { asset: theme.assets.piece, color: theme.seats[0].color };
    expect(pieceSources(theme, 0, undefined, 'yellow')).toEqual([coat, base]);
    expect(pieceSources(theme, 0, 'c01', 'yellow')).toEqual([{ asset: 'character.c01.sprite', color: theme.seats[0].color }, coat, base]);
  });
});
