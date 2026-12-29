// Danh tính người chơi / đội và tiện ích màu quân cá nhân (chỉ để hiển thị, không vào MatchState).
// playerColor KHÔNG BAO GIỜ dùng để suy ra đội, quyền sở hữu quân, vị trí xuất phát, đường về đích hay mục tiêu.
import { BOARD_SURFACES, COLOR_RULES, PLAYER_SYMBOLS, TEAMS, TEAM_ART_DEFAULTS, TEAM_ORDER } from '@ccn/content';
import { getMap } from './map';
import { partnerOf, teamIdOf, teamOf } from './teams';
import type { MatchState, Seat } from './types';

export interface PlayerIdentity {
  playerId: string;
  /** màu người chơi chọn (#rrggbb) hoặc null = dùng màu ghế mặc định */
  playerColor: string | null;
  playerSymbol: string;
  characterId?: string;
  seatIndex: Seat;
  teamId: string | null;
  teamColor: string | null;
  teamEmblem: string | null;
  teammateId: string | null;
  finishedPieces: number;
  teamProgress: number;
}

export const symbolOfSeat = (seat: number): string => PLAYER_SYMBOLS[seat % PLAYER_SYMBOLS.length];

/** Đội trưởng = người thật ngồi ghế thấp nhất của đội (A1 / B1, nếu ghế đó là máy thì người kế). Suy ra từ chỗ ngồi, không lưu thêm. */
export function teamCaptainSeat(seats: readonly { seat: number; kind?: string }[], team: number): number | null {
  const humans = seats.filter((s) => s.kind === 'human' && s.seat % 2 === team).map((s) => s.seat).sort((a, b) => a - b);
  return humans.length ? humans[0] : null;
}
export const TEAM_NAME_MAX = 16;
/** Tên đội do người chơi đặt: bỏ ký tự điều khiển và < > ; gộp khoảng trắng; tối đa 16 ký tự. Rỗng → null (dùng tên mặc định). */
export function cleanTeamName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const s = input.normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  return s ? [...s].slice(0, TEAM_NAME_MAX).join('').trim() || null : null;
}

/** "#abc", "abc", "#AABBCC" → "#aabbcc"; không hợp lệ → null. */
export function normalizeHex(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let s = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(s)) s = [...s].map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/.test(s) ? `#${s}` : null;
}

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const luminance = (hex: string): number => { const [r, g, b] = rgb(hex); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
/** Tỉ lệ tương phản WCAG, 1..21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function lab(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map(lin);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
/** Khoảng cách màu CIE76 (ΔE): ~2 gần như không phân biệt được, <18 dễ nhầm trên bàn cờ nhỏ. */
export function colorDistance(a: string, b: string): number {
  const [l1, a1, b1] = lab(a), [l2, a2, b2] = lab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export type ColorWarningKind = 'similar_player' | 'similar_team_color' | 'low_contrast';
export interface ColorWarning { kind: ColorWarningKind; seat?: number; teamId?: string; message: string }

/**
 * Cảnh báo (không cấm) cho một màu quân. `others`: màu người chơi khác trong phòng.
 * Trùng màu phe cũng chỉ cảnh báo: quyền sở hữu luôn có ký hiệu cá nhân đi kèm.
 */
export function colorWarnings(color: string, others: readonly { seat: number; color: string; name?: string }[] = [], teamIds: readonly string[] = TEAM_ORDER): ColorWarning[] {
  const c = normalizeHex(color);
  if (!c) return [];
  const out: ColorWarning[] = [];
  for (const o of others) {
    const oc = normalizeHex(o.color);
    if (oc && colorDistance(c, oc) < COLOR_RULES.similarDeltaE) out.push({ kind: 'similar_player', seat: o.seat, message: `Màu này rất giống màu của ${o.name ?? `ghế ${o.seat + 1}`}. Quân sẽ được phân biệt bằng ký hiệu riêng.` });
  }
  for (const id of teamIds) {
    if (colorDistance(c, TEAMS[id].color) < COLOR_RULES.teamSimilarDeltaE) out.push({ kind: 'similar_team_color', teamId: id, message: `Màu này gần màu nhận diện phe ${TEAMS[id].name}. Vẫn dùng được; phe được thể hiện bằng viền và huy hiệu.` });
  }
  // chỉ khi cả độ sáng lẫn sắc độ đều gần mặt bàn (tím trên cỏ cùng độ sáng vẫn nhìn rõ nhờ khác màu)
  const blends = BOARD_SURFACES.some((s) => contrastRatio(c, s) < COLOR_RULES.minContrast && colorDistance(c, s) < COLOR_RULES.surfaceDeltaE);
  if (blends) out.push({ kind: 'low_contrast', message: 'Màu này khó nhìn trên mặt bàn cờ (độ tương phản thấp). Quân sẽ có viền để dễ thấy hơn.' });
  return out;
}

export interface IdentityInput { seat: Seat; pid?: string; character?: string; color?: string | null }

/** Ghép danh tính đầy đủ. `state` (tùy chọn) cho số quân về đích; không có thì 0. */
export function buildIdentities(seats: readonly IdentityInput[], config: { teams?: boolean }, state?: MatchState): PlayerIdentity[] {
  const cfg = { config: { teams: !!config.teams } };
  const idOf = (s: IdentityInput) => s.pid ?? `seat-${s.seat}`;
  const finished = (seat: Seat) => {
    if (!state) return 0;
    const min = getMap(state.mapId).loopLength - 1 + state.config.winMinStep;
    return state.pieces.filter((p) => p.seat === seat && p.prog >= min).length;
  };
  const byseat = new Map(seats.map((s) => [s.seat, s]));
  return seats.map((s) => {
    const teamId = teamIdOf(cfg, s.seat);
    const mate = cfg.config.teams ? byseat.get(partnerOf(s.seat)) : undefined;
    const teamSeats = cfg.config.teams ? seats.filter((x) => teamOf(x.seat) === teamOf(s.seat)) : [s];
    return {
      playerId: idOf(s), playerColor: normalizeHex(s.color) ?? null, playerSymbol: symbolOfSeat(s.seat), characterId: s.character,
      seatIndex: s.seat, teamId, teamColor: teamId ? TEAMS[teamId].color : null, teamEmblem: teamId ? `${TEAMS[teamId].emblem}#${TEAMS[teamId].emblemFrame}` : null,
      teammateId: mate ? idOf(mate) : null, finishedPieces: finished(s.seat), teamProgress: teamSeats.reduce((n, x) => n + finished(x.seat), 0),
    };
  });
}

/** Danh tính (Tứ Linh) của đội ở ô `slot`: lựa chọn của đội, thiếu/không hợp lệ thì mặc định (Thanh Long | Chu Tước). */
export function teamIdentityOf(slot: number, chosen?: readonly (string | null | undefined)[] | null): string {
  const c = chosen?.[slot % 2];
  return c && Object.hasOwn(TEAMS, c) ? c : TEAM_ORDER[slot % 2];
}
/** Bộ hình đội đã có asset (rồng/phượng) dùng cho danh tính này; danh tính chưa có hình thì dùng bộ mặc định của ô đội. */
export function teamArtOf(slot: number, chosen?: readonly (string | null | undefined)[] | null): string {
  return TEAMS[teamIdentityOf(slot, chosen)].art ?? TEAM_ART_DEFAULTS[slot % 2];
}

/** Nhãn ô trong phòng 2v2: A1 B1 A2 B2 theo thứ tự lượt (ghế 0..3). */
export function seatSlot(seat: number): { teamId: string; team: 0 | 1; label: string } {
  const team = (seat % 2) as 0 | 1;
  return { teamId: TEAM_ORDER[team], team, label: `${team === 0 ? 'A' : 'B'}${Math.floor(seat / 2) + 1}` };
}

/** Cấu hình đội hợp lệ để bắt đầu: đủ 4 ghế, mỗi đội 2 người (người hoặc máy). Trả về lý do nếu chưa hợp lệ. */
export function teamLayoutProblem(filledSeats: readonly number[]): string | null {
  const per = [0, 0];
  for (const s of filledSeats) per[s % 2]++;
  if (per[0] !== 2 || per[1] !== 2) return 'Mỗi đội cần đủ 2 người (thêm máy nếu muốn)';
  return null;
}
