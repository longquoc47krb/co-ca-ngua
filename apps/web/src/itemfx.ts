import { itemArt, itemArtNow } from './assets';

/** Lớp phủ nhặt/dùng vật phẩm: vầng sáng (fx/pickup hoặc fx/active) và tranh vật phẩm bay lên. Dùng ảnh nền trong suốt `board/`. */
export async function itemFloat(kind: 'pickup' | 'active', itemId: string | null, point: { x: number; y: number } | null) {
  if (typeof document === 'undefined') return;
  const art = itemArtNow() ?? (await itemArt());
  if (!art) return;
  const p = point ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const box = document.createElement('div');
  box.className = 'item-float';
  box.style.left = `${p.x}px`;
  box.style.top = `${p.y}px`;
  const fx = art.fx(kind);
  if (fx) { const g = document.createElement('img'); g.className = 'glow'; g.src = fx; g.alt = ''; box.appendChild(g); }
  const url = itemId ? art.url(itemId, 'board') : null;
  if (url) { const i = document.createElement('img'); i.className = 'art'; i.src = url; i.alt = ''; box.appendChild(i); }
  if (!box.firstChild) return;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1500);
}
