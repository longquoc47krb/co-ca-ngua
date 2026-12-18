// Áo khoác đã chọn, lưu trên máy theo người chơi (người thứ mấy), tách khỏi mã ghế.
import { findOutfit } from '@ccn/engine';
import { create } from 'zustand';
import { THEME } from './theme';

function read(key: string): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** '' = mặc định; mã cũ không còn trong theme cũng về mặc định. */
function store(key: string) {
  return {
    get: (i: number): string => findOutfit(THEME, read(key)[i])?.id ?? '',
    set: (i: number, id: string) => {
      const list = Array.from({ length: 4 }, (_, k) => read(key)[k] ?? '');
      list[i] = id;
      try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* chế độ riêng tư: chỉ nhớ trong phiên */ }
    },
  };
}

// áo của người nhớ theo người thứ mấy trên máy; áo của máy nhớ theo ghế
export const { get: savedOutfit, set: saveOutfit } = store('ccn.outfits');
export const { get: savedBotOutfit, set: saveBotOutfit } = store('ccn.botOutfits');

/** Áo của người chơi chính, dùng chung cho sảnh và hồ sơ nên đổi một nơi là thấy ngay. */
export const useMyOutfit = create(() => ({ outfit: savedOutfit(0) }));
export const setMyOutfit = (id: string) => { saveOutfit(0, id); useMyOutfit.setState({ outfit: id }); };
