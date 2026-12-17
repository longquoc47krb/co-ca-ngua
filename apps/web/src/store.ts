import { create } from 'zustand';
import type { MatchState, Seat, StampedEvent } from '@ccn/engine';
import type { Profile } from './net';

export interface RoomSeat {
  seat: number; kind?: 'human' | 'bot'; pid?: string; name?: string; level?: string; ready?: boolean; online?: boolean; empty?: 'open' | 'closed';
}
export interface RoomView {
  roomId: string; inviteCode: string; name: string; hostPid: string | null; status: 'LOBBY' | 'READY_CHECK' | 'PLAYING' | 'CLOSED';
  settings: { rulePreset: 'chuan-viet' | 'nhanh'; mapId: string; isPrivate: boolean; maxPlayers: number; stopOnFirstWinner: boolean };
  readyDeadline: number | null; matchId: string | null; seats: RoomSeat[];
}
export interface MatchMeta {
  matchId: string; seedHash: string; mapId: string; ruleConfig: MatchState['config'];
  seats: { seat: Seat; pid?: string; name: string; kind: 'human' | 'bot'; status: string; level?: string }[];
}
export interface TurnInfo { seat: Seat; phase: 'ROLL' | 'MOVE'; dice: number | null; legal: number[]; deadline: number | null; round: number }
export interface PieceLite { id: number; seat: Seat; prog: number }
export interface ChatMsg { seat: number | null; name: string; text: string; at: number }
export interface MatchEnded {
  matchId: string; ranking: Seat[]; seed: number; reason: string; closesAt: number;
  scores: { seat: Seat; rank: number; captures: number; captured: number; sixes: number; distance: number }[];
}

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
  diceValue: number | null;
  banner: { text: string; kind: 'info' | 'good' | 'bad'; id: number } | null;
  log: string[];
  chat: ChatMsg[];
  emotes: { seat: number; emoteId: number; id: number }[];
  conn: Record<number, string>;
  result: MatchEnded | null;
  version: number;
  eventSeq: number;
  snap: number;
  toast: string | null;
  lowQuality: boolean;
  ui: { profileOpen: boolean; sound: boolean; fast: boolean; chatOpen: boolean; menuOpen: boolean };
  set: (p: Partial<GameStore>) => void;
  setUi: (p: Partial<GameStore['ui']>) => void;
  say: (text: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export const useGame = create<GameStore>((set) => ({
  booted: false, profile: null, pendingRecovery: null, connected: false, room: null, match: null, pieces: [], turn: null, busy: false,
  diceValue: null, banner: null, log: [], chat: [], emotes: [], conn: {}, result: null, version: 0, eventSeq: 0, snap: 0, toast: null, lowQuality: false,
  ui: { profileOpen: false, sound: true, fast: false, chatOpen: false, menuOpen: false },
  set: (p) => set(p),
  setUi: (p) => set((s) => ({ ui: { ...s.ui, ...p } })),
  say: (text) => {
    set({ toast: text });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toast: null }), 3200);
  },
}));

export const mySeatOf = (s: { profile: Profile | null; match: MatchMeta | null; room: RoomView | null }): Seat | null => {
  const pid = s.profile?.publicId;
  const fromMatch = s.match?.seats.find((x) => x.pid === pid)?.seat;
  if (fromMatch !== undefined) return fromMatch;
  const fromRoom = s.room?.seats.find((x) => x.pid === pid)?.seat;
  return fromRoom === undefined ? null : (fromRoom as Seat);
};

export type { StampedEvent };
