import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BALANCE, CINEMATICS, STATUSES, STATUS_RULES, ITEMS, ITEM_CONFIG, CHARACTERS, MAPS, RULE_PRESETS, SKILLS, THEMES, findOutfit, pieceSources, seatLooks, ARENAS } from '../src';
import { balanceSchema, cinematicSchema, statusFileSchema, characterSchema, itemBalanceSchema, itemSchema, mapSchema, ruleSchema, skillSchema, themeSchema, arenaSchema } from '../src/schema';

describe('content pack', () => {
  it('mọi bản đồ, luật, theme đúng schema', () => {
    for (const m of Object.values(MAPS)) mapSchema.parse(m);
    for (const r of Object.values(RULE_PRESETS)) ruleSchema.parse(r);
    for (const t of Object.values(THEMES)) themeSchema.parse(t);
    for (const [id, a] of Object.entries(ARENAS)) expect(arenaSchema.parse(a).id).toBe(id);
  });

  it('nhân vật và kỹ năng đúng schema, tham chiếu khớp nhau', () => {
    for (const [id, s] of Object.entries(SKILLS)) expect(skillSchema.parse(s).id).toBe(id);
    for (const [id, c] of Object.entries(CHARACTERS)) {
      expect(characterSchema.parse(c).id).toBe(id);
      expect(SKILLS).toHaveProperty([c.skill]);
    }
  });

  it('mỗi nhân vật có kịch bản cut-in đúng schema, nguyên tố riêng và tổng thời lượng ≈ 1,65 giây', () => {
    const elements = new Set<string>();
    for (const id of Object.keys(CHARACTERS)) {
      const c = cinematicSchema.parse(CINEMATICS[id]);
      elements.add(c.element);
      expect(c.timeline.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(1500);
      expect(c.timeline.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(2200);
    }
    expect(elements.size).toBe(Object.keys(CHARACTERS).length);
  });

  it('trạng thái hiệu ứng đúng schema, tham chiếu khớp, và mọi op status trỏ tới trạng thái có thật', () => {
    statusFileSchema.parse({ rules: STATUS_RULES, statuses: STATUSES });
    balanceSchema.parse(BALANCE);
    for (const [id, st] of Object.entries(STATUSES)) {
      expect(st.id).toBe(id);
      for (const b of st.blockedBy) expect(STATUSES).toHaveProperty([b]);
    }
    for (const def of [...Object.values(SKILLS), ...Object.values(ITEMS)]) {
      for (const e of def.effects) if (e.op === 'status') expect(STATUSES).toHaveProperty([e.status]);
    }
  });

  it('vật phẩm đúng schema', () => {
    itemBalanceSchema.parse({ itemSystem: ITEM_CONFIG });
    for (const [id, item] of Object.entries(ITEMS)) expect(itemSchema.parse(item).id).toBe(id);
  });

  it('mọi Asset ID trong theme đều đã có asset request', () => {
    const { requests } = JSON.parse(readFileSync(new URL('../../../docs/assets/ASSET_REQUESTS.json', import.meta.url), 'utf8'));
    const known = new Set(requests.map((r: { id: string }) => r.id));
    for (const t of Object.values(THEMES)) for (const id of [...Object.values(t.assets), ...Object.values(t.fx)]) expect(known).toContain(id);
    // hiệu ứng khai trong kỹ năng / vật phẩm phải có chỗ cho spritesheet
    for (const def of [...Object.values(SKILLS), ...Object.values(ITEMS)]) expect(Object.keys(THEMES['san-dinh'].fx)).toContain(def.presentation.fx);
    for (const c of Object.values(CHARACTERS)) for (const id of Object.values(c.assets)) expect(known).toContain(id);
    for (const t of Object.values(THEMES)) {
      const w = t.wardrobe;
      for (const x of w.styles) if (x.suggest) expect(t.outfits.map((o) => o.id)).toContain(x.suggest);
      for (const id of [w.body, w.emote, ...w.manes.map((m) => m.asset), ...w.styles.flatMap((x) => [x.asset, x.front, x.back])]) if (id) expect(known).toContain(id);
    }
  });

  it('màu quân tự chọn thay màu hiển thị, không đụng ghế khác và áo', () => {
    const theme = THEMES['san-dinh'];
    const looks = seatLooks(theme, [{ seat: 0, color: '#AA33CC' }, { seat: 1 }, { seat: 2, outfit: 'teal.braid.den.baba', color: '#ffffff' }]);
    expect(looks[0]).toMatchObject({ color: '#aa33cc', custom: true });
    expect(looks[1].custom).toBeUndefined();
    expect(looks[1].color).toBe(theme.seats[1].color);
    expect(seatLooks(theme, [{ seat: 0, color: 'hỏng' }])[0].custom).toBeUndefined();
    // áo ghép: lớp áo lấy màu tự chọn, lông/bờm giữ nguyên
    const src = pieceSources(theme, looks[2])[0];
    const plain = pieceSources(theme, seatLooks(theme, [{ seat: 2, outfit: 'teal.braid.den.baba' }])[2])[0];
    expect(src.layers.length).toBe(plain.layers.length);
    expect(src.layers.some((l) => l.color === '#ffffff')).toBe(true);
    const shirt = theme.outfits.find((o) => o.id === 'teal')!.color;
    expect(src.layers.map((l, i) => (plain.layers[i].color === shirt ? '#ffffff' : plain.layers[i].color))).toEqual(src.layers.map((l) => l.color));
  });

  it('màu áo: mã không trùng, mã thiếu hoặc lạ dùng ngựa mặc định màu ghế', () => {
    const theme = THEMES['san-dinh'];
    expect(new Set(theme.outfits.map((o) => o.id)).size).toBe(10);
    for (const s of theme.seats) expect(findOutfit(theme, s.coat)).toBeDefined();
    for (const outfit of [undefined, '', 'khong_co']) {
      const look = seatLooks(theme, [{ seat: 2, outfit }])[2];
      expect(look).toEqual({ color: theme.seats[2].color, name: theme.seats[2].name, ink: theme.seats[2].patternInk });
      expect(pieceSources(theme, look)).toEqual([{ layers: [{ asset: theme.assets.piece, color: theme.seats[2].color }], color: theme.seats[2].color, face: theme.baseFace }]);
    }
  });

  it('màu người chơi theo áo đã chọn', () => {
    const theme = THEMES['san-dinh'];
    const look = seatLooks(theme, [{ seat: 0, outfit: 'pink' }])[0];
    expect(look).toMatchObject({ color: '#FF72B0', name: 'Hồng', outfit: 'pink.flow.kem.scarf' });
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

  it('ngựa ghép: thân và bờm theo màu lông, áo theo màu áo, đúng thứ tự lớp', () => {
    const theme = THEMES['san-dinh'];
    const look = seatLooks(theme, [{ seat: 0, outfit: 'teal.braid.den.baba' }])[0];
    const [horse, fallback] = pieceSources(theme, look);
    expect(horse.layers).toEqual([
      { asset: 'piece.wardrobe.outfit_baba_back', color: '#12CDBA' },
      { asset: 'piece.wardrobe.body', color: '#3a3634' },
      { asset: 'piece.wardrobe.outfit_baba', color: '#12CDBA' },
      { asset: 'piece.wardrobe.head_braid', color: '#3a3634' },
      { asset: 'piece.wardrobe.outfit_baba_front', color: '#12CDBA' },
    ]);
    expect(fallback.layers[0].asset).toBe(theme.assets.piece);
    expect(horse.emote).toEqual({ asset: 'piece.wardrobe.emote', color: '#3a3634' });
    expect(fallback.emote).toBeUndefined();
  });

  it('không áo: vẫn giữ màu người chơi và không cho người khác trùng', () => {
    const theme = THEMES['san-dinh'];
    const looks = seatLooks(theme, [{ seat: 0, outfit: 'teal.spiky.xam.none' }, { seat: 1, outfit: 'teal' }]);
    expect(looks[0].color).toBe('#12CDBA');
    expect(looks[1].outfit).toBeUndefined();
    expect(pieceSources(theme, looks[0])[0].layers.map((l) => l.asset)).toEqual(['piece.wardrobe.body', 'piece.wardrobe.head_spiky']);
  });

  it('đọc mã cũ, bỏ qua phần lạ', () => {
    const theme = THEMES['san-dinh'];
    expect(findOutfit(theme, 'teal:bare')!.id).toBe('teal.flow.kem.none');
    expect(findOutfit(theme, 'teal.xx.yy.zz')!.id).toBe('teal.flow.kem.scarf');
    expect(findOutfit(theme, 'xx.flow.kem.scarf')).toBeUndefined();
  });
});
