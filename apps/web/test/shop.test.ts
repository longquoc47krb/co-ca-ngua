import { describe, expect, it } from 'vitest';
import { ITEM_CONFIG, shopCatalog, shopPrice } from '@ccn/engine';
import { shopBlock } from '../src/shopRules';

const common = shopCatalog().find((i) => i.rarity === 'common')!.id;
const legendary = shopCatalog().filter((i) => i.rarity === 'legendary');
const base = { itemId: common, energy: 500, bag: [] as string[], myTurn: true, bought: 0, drafting: false };

describe('nút mua ở cửa hàng', () => {
  it('mua được khi đủ điều kiện', () => expect(shopBlock(base)).toBeNull());
  it('khóa kèm lý do', () => {
    expect(shopBlock({ ...base, myTurn: false })).toBe('Chưa tới lượt');
    expect(shopBlock({ ...base, drafting: true })).toBe('Đang chọn vật phẩm');
    expect(shopBlock({ ...base, bought: ITEM_CONFIG.shop.maxBuysPerTurn })).toBe('Đã mua ở lượt này');
    expect(shopBlock({ ...base, bag: Array(ITEM_CONFIG.inventory.maxSlots).fill('x') })).toBe('Túi đã đầy');
    expect(shopBlock({ ...base, energy: shopPrice(shopCatalog()[0]) - 1 })).toBe('Thiếu năng lượng');
    expect(shopBlock({ ...base, bag: Array(ITEM_CONFIG.inventory.maxDuplicateItems).fill(common) })).toBe('Đã có tối đa món này');
    expect(shopBlock({ ...base, itemId: legendary[1].id, bag: [legendary[0].id] })).toBe('Đã có huyền thoại');
  });
});
