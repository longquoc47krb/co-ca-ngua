import { describe, expect, it } from 'vitest';
import { apply, canBuy, createMatch, ITEM_CONFIG, ITEMS, IllegalActionError, RULE_PRESETS, shopCatalog, shopPrice, shopPriceFor, shopWait, validateAction, type MatchState } from '../src';

function setup(energy = 200): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, items: true });
  s.itemTiles = [];
  s.energy = { 0: energy, 1: energy, 2: 0, 3: 0 };
  s.turn.seat = 0;
  return s;
}
/** apply trả về trạng thái mới: gộp ngược vào s để các test dùng chung một biến */
const buy = (s: MatchState, itemId: string) => { const r = apply(s, { type: 'buy_item', itemId }); Object.assign(s, r.state); return r; };
const find = (rarity: string) => shopCatalog().find((i) => i.rarity === rarity)!.id;

describe('cửa hàng vật phẩm', () => {
  it('danh mục gồm mọi vật phẩm, giá theo độ hiếm từ dữ liệu', () => {
    expect(shopCatalog()).toHaveLength(Object.keys(ITEMS).length);
    for (const it of shopCatalog()) expect(shopPrice(it)).toBe(it.shopPrice ?? ITEM_CONFIG.shop.price[it.rarity]);
  });

  it('mua trừ năng lượng, thêm vào túi, ghi sự kiện', () => {
    const s = setup();
    const id = find('common');
    const before = s.energy[0];
    const { events } = buy(s, id);
    expect(s.energy[0]).toBe(before - shopPrice(ITEMS[id]));
    expect(s.inventory[0]).toEqual([id]);
    expect(events.some((e) => e.type === 'item_bought' && e.itemId === id)).toBe(true);
    expect(events.some((e) => e.type === 'energy' && e.reason === 'shop' && e.amount < 0)).toBe(true);
  });

  it('tối đa số món mỗi lượt', () => {
    const s = setup();
    buy(s, find('common'));
    expect(canBuy(s, 0, find('uncommon')).ok).toBe(false);
    expect(() => buy(s, find('uncommon'))).toThrow(IllegalActionError);
  });

  it('không đủ năng lượng, túi đầy, không phải lượt mình, đang draft đều bị từ chối', () => {
    const poor = setup(ITEM_CONFIG.shop.price.common - 1);
    expect(canBuy(poor, 0, find('common')).ok).toBe(false);
    const full = setup();
    full.inventory[0] = ['a', 'b', 'c', 'd', 'e', 'f'];
    expect(canBuy(full, 0, find('common')).reason).toBe('Túi đã đầy');
    expect(() => validateAction(setup(), 1, { type: 'buy_item', itemId: find('common') })).toThrow(IllegalActionError);
    expect(canBuy(setup(), 1, find('common')).ok).toBe(false);
    const drafting = setup();
    drafting.draft = { id: 'd1', seat: 0, source: 'tile', tile: null, choices: [find('common')], autoPick: find('common'), seconds: 10, resume: { kind: 'advance' } } as never;
    expect(canBuy(drafting, 0, find('common')).ok).toBe(false);
  });

  it('mua xong phải chờ vài vòng, và mỗi món đã mua làm giá tăng thêm', () => {
    const s = setup(500);
    const id = find('common');
    const base = shopPrice(ITEMS[id]);
    expect(shopPriceFor(s, 0, ITEMS[id])).toBe(base);
    const before = s.energy[0];
    buy(s, id);
    expect(s.energy[0]).toBe(before - base);
    expect(shopWait(s, 0)).toBe(ITEM_CONFIG.shop.cooldownRounds);
    expect(shopPriceFor(s, 0, ITEMS[id])).toBe(Math.round(base * (1 + ITEM_CONFIG.shop.priceStep)));
    // sang lượt mới cùng vòng: vẫn bị chặn vì hồi chờ, kể cả khi đã sang lượt cá nhân khác
    s.turn.buys = 0;
    expect(canBuy(s, 0, id).ok).toBe(false);
    expect(canBuy(s, 0, id).reason).toMatch(/Chờ/);
    // đủ số vòng thì mua tiếp được, người khác không bị ảnh hưởng
    expect(canBuy(setup(500), 0, id).ok).toBe(true);
    s.round += ITEM_CONFIG.shop.cooldownRounds;
    expect(shopWait(s, 0)).toBe(0);
    expect(canBuy(s, 0, id).ok).toBe(true);
    const second = s.energy[0];
    buy(s, id);
    expect(s.energy[0]).toBe(second - Math.round(base * (1 + ITEM_CONFIG.shop.priceStep)));
    expect(shopPriceFor(s, 0, ITEMS[id])).toBe(Math.round(base * (1 + 2 * ITEM_CONFIG.shop.priceStep)));
    expect(shopPriceFor(s, 1, ITEMS[id])).toBe(base);
  });

  it('theo giới hạn trùng và huyền thoại của túi', () => {
    const s = setup(500);
    const common = find('common');
    s.inventory[0] = Array(ITEM_CONFIG.inventory.maxDuplicateItems).fill(common);
    expect(canBuy(s, 0, common).ok).toBe(false);
    const leg = shopCatalog().filter((i) => i.rarity === 'legendary');
    s.inventory[0] = [leg[0].id];
    expect(canBuy(s, 0, leg[1].id).ok).toBe(false);
  });

  it('trận không bật vật phẩm thì không có cửa hàng; id lạ bị từ chối', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, items: false });
    s.energy[0] = 200;
    expect(canBuy(s, 0, find('common')).ok).toBe(false);
    expect(canBuy(setup(), 0, 'item.khong_co').ok).toBe(false);
  });
});
