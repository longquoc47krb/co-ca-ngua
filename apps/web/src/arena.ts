// Bản đồ chọn lần trước trên máy này, để lần sau khỏi chọn lại. Bản đồ của trận đang chơi nằm trong `match.arena`.
import { ARENAS, arenaId } from '@ccn/engine';

const KEY = 'ccn.arena.v1';
export const lastArena = (): string => { try { return arenaId(localStorage.getItem(KEY) ?? undefined); } catch { return arenaId(); } };
/** Gói nhạc của bản đồ (null = dùng nhạc chung). */
export const musicPackOf = (arena?: string): string | null => ARENAS[arenaId(arena)]?.music ?? null;
export function rememberArena(id: string) { try { localStorage.setItem(KEY, id); } catch { /* chế độ riêng tư */ } }
