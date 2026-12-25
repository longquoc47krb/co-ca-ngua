import { describe, expect, it } from 'vitest';
import { ITEM_CONFIG, ITEMS, shopCatalog, shopPrice } from '@ccn/engine';
import { shopBlock, shopCost } from '../src/shopRules';

const common = shopCatalog().find((i) => i.rarity === 'common')!.id;
const legendary = shopCatalog().filter((i) => i.rarity === 'legendary');
const base = { itemId: common, energy: 500, bag: [] as string[], myTurn: true, bought: 0, drafting: false };

describe('nút mua ở cửa hàng', () => {
  it('mua được khi đủ điều kiện', () => expect(shopBlock(base)).toBeNull());
  it('giá thật tăng theo số món đã mua và khớp engine', () => {
    expect(shopCost(common, 0)).toBe(shopPrice(ITEMS[common]));
    expect(shopCost(common, 2)).toBe(Math.round(shopPrice(ITEMS[common]) * (1 + 2 * ITEM_CONFIG.shop.priceStep)));
    const price = shopCost(common, 3);
    expect(shopBlock({ ...base, energy: price - 1, count: 3 })).toBe('Thiếu năng lượng');
    expect(shopBlock({ ...base, energy: price, count: 3 })).toBeNull();
  });
  it('khóa kèm lý do', () => {
    expect(shopBlock({ ...base, myTurn: false })).toBe('Chưa tới lượt');
    expect(shopBlock({ ...base, drafting: true })).toBe('Đang chọn vật phẩm');
    expect(shopBlock({ ...base, bought: ITEM_CONFIG.shop.maxBuysPerTurn })).toBe('Đã mua ở lượt này');
    expect(shopBlock({ ...base, wait: 1 })).toBe('Chờ 1 vòng');
    expect(shopBlock({ ...base, bag: Array(ITEM_CONFIG.inventory.maxSlots).fill('x') })).toBe('Túi đã đầy');
    expect(shopBlock({ ...base, energy: shopPrice(shopCatalog()[0]) - 1 })).toBe('Thiếu năng lượng');
    expect(shopBlock({ ...base, bag: Array(ITEM_CONFIG.inventory.maxDuplicateItems).fill(common) })).toBe('Đã có tối đa món này');
    expect(shopBlock({ ...base, itemId: legendary[1].id, bag: [legendary[0].id] })).toBe('Đã có huyền thoại');
  });
});
