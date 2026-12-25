import { create } from 'zustand';
import type { Seat, StampedEvent } from '@ccn/engine';
import type { MatchEnded, MatchMeta, RoomView, TurnInfo } from '@ccn/protocol';
import type { Profile } from './net';
import { sfx } from './sound';

export interface LogLine { text: string; kind: 'normal' | 'skill' | 'item'; seat?: number; at?: number }

export type { MatchEnded, MatchMeta, RoomView, TurnInfo };

export type DieChoice = 0 | 1 | 'sum';
const DIE_ORDER: DieChoice[] = ['sum', 0, 1];
export const dieOf = (move: { die?: number }): DieChoice => (move.die ?? 'sum') as DieChoice;
/** Lựa chọn đang có hiệu lực: cái người chơi bấm nếu còn đi được, không thì cái đầu tiên đi được. */
export const activeDie = (turn: TurnInfo, choice: DieChoice | null): DieChoice => {
  const usable = DIE_ORDER.filter((d) => turn.moves.some((m) => dieOf(m) === d));
  return choice !== null && usable.includes(choice) ? choice : usable[0] ?? 'sum';
};
/** Quân đi được bằng lựa chọn đang có hiệu lực. */
export const movableNow = (turn: TurnInfo, choice: DieChoice | null): number[] => {
  const die = activeDie(turn, choice);
  return turn.moves.filter((m) => dieOf(m) === die).map((m) => m.pieceId);
};

export interface PieceLite { id: number; seat: Seat; prog: number }
export interface ChatMsg { seat: number | null; name: string; text: string; at: number }
interface GameStore {
  booted: boolean;
  profile: Profile | null;
  pendingRecovery: string | null;
  connected: boolean;
  room: RoomView | null;
  match: MatchMeta | null;
  pieces: PieceLite[];
  turn: TurnInfo | null;
  busy: boolean;
  diceValue: number[] | null;
  /** 2 xúc xắc: người chơi đang chọn đi bằng viên nào */
  dieChoice: DieChoice | null;
  /** hiệu ứng lên cấp đang chiếu */
  levelUp: { id: number; seat: number; level: number; cap: number; gain?: string[] } | null;
  /** kết quả vật phẩm "xem": túi của đối thủ, hiện ở một bảng nhỏ cho tới khi người chơi đóng */
  reveal: { id: number; target: number; items: string[] } | null;
  /** thông báo cổng chuồng vừa mở */
  gateNotice: { seat: number; id: number } | null;
  banner: { text: string; kind: 'info' | 'good' | 'bad'; id: number } | null;
  log: LogLine[];
  chat: ChatMsg[];
  emotes: { seat: number; emoteId: number; id: number }[];
  conn: Record<number, string>;
  result: MatchEnded | null;
  /** khác null = đang chơi offline; danh sách ghế do người trên máy này điều khiển */
  localSeats: Seat[] | null;
  /** đang chơi offline ở chế độ thử nghiệm */
  sandbox: boolean;
  localSetup: boolean;
  /** đang chọn mục tiêu: cho kỹ năng, hoặc cho vật phẩm ở ô túi số mấy */
  targeting: 'skill' | number | null;
  /** lựa chọn thứ nhất, khi vật phẩm cần hai lựa chọn */
  firstTarget: number | null;
  /** quân đang được xem hiệu ứng (chạm vào quân trên bàn) */
  inspect: number | null;
  inspectAt: { x: number; y: number } | null;
  version: number;
  eventSeq: number;
  snap: number;
  toast: string | null;
  lowQuality: boolean;
  /** băng giới thiệu khi ai đó dùng kỹ năng / vật phẩm; `itemId` null = vật phẩm giấu */
  cutin: { kind: 'skill' | 'item'; defId: string | null; seat: number; id: number; ms: number; /** câu mô tả tác động cụ thể */ text: string } | null;
  ui: { profileOpen: boolean; sound: boolean; fast: boolean; chatOpen: boolean; menuOpen: boolean };
  set: (p: Partial<GameStore>) => void;
  setUi: (p: Partial<GameStore['ui']>) => void;
  say: (text: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export const useGame = create<GameStore>((set) => ({
  booted: false, profile: null, pendingRecovery: null, connected: false, room: null, match: null, pieces: [], turn: null, busy: false,
  diceValue: null, dieChoice: null, banner: null, gateNotice: null, levelUp: null, reveal: null, log: [], chat: [], emotes: [], conn: {}, result: null, localSeats: null, sandbox: false, localSetup: false, targeting: null, firstTarget: null, inspect: null, inspectAt: null, cutin: null, version: 0, eventSeq: 0, snap: 0, toast: null, lowQuality: false,
  ui: { profileOpen: false, sound: true, fast: false, chatOpen: false, menuOpen: false },
  set: (p) => set(p),
  setUi: (p) => set((s) => ({ ui: { ...s.ui, ...p } })),
  say: (text) => {
    set({ toast: text });
    sfx.toast();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toast: null }), 3200);
  },
}));

type Who = { profile: Profile | null; match: MatchMeta | null; room: RoomView | null; localSeats: Seat[] | null };
/** Ghế làm góc nhìn của máy này. */
export const mySeatOf = (s: Who): Seat | null => {
  if (s.localSeats) return s.localSeats[0] ?? null;
  const pid = s.profile?.publicId;
  const fromMatch = s.match?.seats.find((x) => x.pid === pid)?.seat;
  if (fromMatch !== undefined) return fromMatch;
  const fromRoom = s.room?.seats.find((x) => x.pid === pid)?.seat;
  return fromRoom === undefined ? null : (fromRoom as Seat);
};

/** Người trên máy này có được điều khiển ghế đó không (hot-seat: nhiều ghế). */
export const canAct = (s: Who, seat: Seat): boolean => (s.localSeats ? s.localSeats.includes(seat) : mySeatOf(s) === seat);

export type { StampedEvent };
