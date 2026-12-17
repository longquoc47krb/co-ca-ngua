// Áo khoác đã chọn, lưu trên máy theo người chơi (người thứ mấy), tách khỏi mã ghế.
import { findOutfit } from '@ccn/engine';
import { THEME } from './theme';

const KEY = 'ccn.outfits';

function read(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** '' = mặc định; mã cũ không còn trong theme cũng về mặc định. */
export const savedOutfit = (player: number): string => findOutfit(THEME, read()[player])?.id ?? '';

export function saveOutfit(player: number, id: string) {
  const list = Array.from({ length: 4 }, (_, i) => read()[i] ?? '');
  list[player] = id;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* chế độ riêng tư: chỉ nhớ trong phiên */ }
}
