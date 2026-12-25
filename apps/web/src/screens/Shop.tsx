// Cửa hàng trong trận: mua vật phẩm bằng năng lượng ở lượt của mình. Máy chủ quyết định; ở đây chỉ báo lý do khóa để người chơi hiểu.
import { ITEM_CONFIG, itemEnergyCost, shopCatalog, shopPrice } from '@ccn/engine';
import { shopBlock, shopCost } from '../shopRules';
import { buyItem } from '../session';
import { mySeatOf, useGame } from '../store';
import { ItemIcon, Modal } from '../ui';

const RARITY: Record<string, string> = { common: 'Thường', uncommon: 'Khá', rare: 'Hiếm', epic: 'Sử thi', legendary: 'Huyền thoại' };
const ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export function ShopPanel({ onClose }: { onClose: () => void }) {
  const turn = useGame((s) => s.turn);
  const mySeat = useGame((s) => mySeatOf(s));
  const drafting = useGame((s) => !!s.turn?.draft);
  const seat = mySeat ?? -1;
  const energy = turn?.energy[seat] ?? 0;
  const bag = turn?.items ?? [];
  const myTurn = turn?.seat === seat;
  const bought = turn?.buys ?? 0;
  const count = turn?.shopCount ?? 0;
  const wait = turn?.shopWait ?? 0;
  const groups = ORDER.map((r) => ({ rarity: r, items: shopCatalog().filter((i) => i.rarity === r) })).filter((g) => g.items.length);
  return (
    <Modal title="Cửa hàng" onClose={onClose} wide className="shop">
      <p className="shop-wallet" role="status">
        Năng lượng: <b>{energy}</b> · Túi: <b>{bag.length}/{ITEM_CONFIG.inventory.maxSlots}</b> · {myTurn ? (wait > 0 ? `Chờ ${wait} vòng mới mua tiếp` : `Còn ${Math.max(0, ITEM_CONFIG.shop.maxBuysPerTurn - bought)} lượt mua`) : 'Chỉ mua được ở lượt của bạn'}{count > 0 && <> · Đã mua <b>{count}</b> món, giá +{Math.round(ITEM_CONFIG.shop.priceStep * count * 100)}%</>}
      </p>
      {groups.map((g) => (
        <section key={g.rarity} className={`shop-group r-${g.rarity}`}>
          <h3>{RARITY[g.rarity]} · từ {Math.min(...g.items.map(shopPrice))} năng lượng</h3>
          <ul className="shop-list">
            {g.items.map((it) => {
              const block = shopBlock({ itemId: it.id, energy, bag, myTurn, bought, drafting, count, wait });
              return (
                <li key={it.id} className="shop-item">
                  <span className="guide-icon"><ItemIcon item={it} /></span>
                  <span className="shop-info"><b>{it.name}</b> <small className="muted">· dùng tốn {itemEnergyCost(it)}</small><br />{it.description}</span>
                  <button type="button" className="btn small shop-buy" disabled={!!block} title={block ?? `Mua với ${shopCost(it.id, count)} năng lượng`} aria-label={`Mua ${it.name}, ${shopCost(it.id, count)} năng lượng${block ? `, ${block}` : ''}`} onClick={() => void buyItem(it.id)}>
                    <b>{shopCost(it.id, count)}</b><small>{block ?? 'Mua'}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Modal>
  );
}
