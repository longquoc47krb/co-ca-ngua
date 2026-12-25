import { ITEM_CONFIG, ITEMS, shopPrice } from '@ccn/engine';

/** Giá thật phải trả: niêm yết tăng `priceStep` cho mỗi món đã mua (phản chiếu `shopPriceFor`). */
export const shopCost = (itemId: string, count: number) => Math.round(shopPrice(ITEMS[itemId]) * (1 + ITEM_CONFIG.shop.priceStep * count));

/** Lý do chưa mua được (null = mua được); phản chiếu `canBuy` của engine để nút khóa đúng chỗ. */
export function shopBlock(args: { itemId: string; energy: number; bag: string[]; myTurn: boolean; bought: number; drafting: boolean; count?: number; wait?: number }): string | null {
  const it = ITEMS[args.itemId];
  if (!args.myTurn) return 'Chưa tới lượt';
  if (args.drafting) return 'Đang chọn vật phẩm';
  if (args.bought >= ITEM_CONFIG.shop.maxBuysPerTurn) return 'Đã mua ở lượt này';
  if ((args.wait ?? 0) > 0) return `Chờ ${args.wait} vòng`;
  if (args.bag.length >= ITEM_CONFIG.inventory.maxSlots) return 'Túi đã đầy';
  if (args.bag.filter((x) => x === it.id).length >= ITEM_CONFIG.inventory.maxDuplicateItems) return 'Đã có tối đa món này';
  if (it.rarity === 'legendary' && args.bag.filter((x) => ITEMS[x]?.rarity === 'legendary').length >= ITEM_CONFIG.inventory.maxLegendaryItems) return 'Đã có huyền thoại';
  if (args.energy < shopCost(it.id, args.count ?? 0)) return 'Thiếu năng lượng';
  return null;
}
