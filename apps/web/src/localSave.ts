// Trận offline đang dở, lưu trên máy này: cấu hình, seed và lịch sử hành động (phát lại là ra đúng trận cũ).
import { ENGINE_VERSION, type Action, type MatchState, type Seat } from '@ccn/engine';
import { create } from 'zustand';
import type { LocalConfig } from './local';

export interface SavedMatch {
  engine: number;
  cfg: LocalConfig;
  seed: string;
  botSeed: number;
  actions: { seat: Seat | null; action: Action }[];
  limitLeftMs: number | null;
  round: number;
  /** dấu vân tay trạng thái: dữ liệu cân bằng đổi thì phát lại ra khác, khi đó bỏ bản lưu */
  sig: string;
}

const KEY = 'ccn.localMatch.v1';
export const stateSig = (s: MatchState) => JSON.stringify([s.version, s.eventSeq, s.turn.seat, s.pieces.map((p) => p.prog), s.energy, s.inventory]);

export function readSaved(): SavedMatch | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SavedMatch | null;
    return v && v.engine === ENGINE_VERSION && Array.isArray(v.actions) ? v : null;
  } catch { return null; }
}

/** `round` của trận đang dở; null nếu không có. Nút "Chơi tiếp" đọc từ đây. */
export const useSaved = create<{ round: number | null }>(() => ({ round: readSaved()?.round ?? null }));

export function writeSaved(v: Omit<SavedMatch, 'engine'>) {
  try { localStorage.setItem(KEY, JSON.stringify({ engine: ENGINE_VERSION, ...v })); useSaved.setState({ round: v.round }); } catch { /* chế độ riêng tư hoặc hết chỗ */ }
}

export function clearSaved() {
  try { localStorage.removeItem(KEY); } catch { /* chế độ riêng tư */ }
  useSaved.setState({ round: null });
}
