// Message socket dùng chung server–client. Schema (client → server) kiểm tra lúc chạy ở server;
// client chỉ import kiểu nên zod không vào bundle web.
import type { MatchState, RulePreset, Seat } from '@ccn/engine';
import { z } from 'zod';

const seat = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const preset = z.enum(['chuan-viet', 'nhanh']);
const settings = {
  rulePreset: preset.optional(),
  isPrivate: z.boolean().optional(),
  maxPlayers: z.number().int().min(2).max(4).optional(),
  stopOnFirstWinner: z.boolean().optional(),
};
const action = z.union([
  z.object({ type: z.literal('roll') }),
  z.object({ type: z.literal('move'), pieceId: z.number().int().min(0).max(15) }),
]);

export const clientMessages = {
  'room:create': z.object({ name: z.string().max(30).optional(), ...settings }),
  'room:join': z.object({ inviteCode: z.string().max(10).optional(), roomId: z.string().max(64).optional() }),
  'room:leave': z.object({}),
  'room:list': z.object({ mode: z.string().optional(), page: z.number().int().min(0).optional() }),
  'room:settings': z.object(settings),
  'room:addBot': z.object({ difficulty: z.enum(['easy', 'medium']).optional(), seat: seat.optional() }),
  'room:kick': z.object({ seat }),
  'room:ready': z.object({ ready: z.boolean() }),
  'room:start': z.object({}),
  'room:rematch': z.object({}),
  'game:action': z.object({ matchId: z.string(), seq: z.number().int().min(1), expectedVersion: z.number().int().optional(), action }),
  'match:resync': z.object({ matchId: z.string(), lastEventSeq: z.number().int().optional() }),
  'chat:send': z.object({ text: z.string().min(1).max(120) }),
  'emote:send': z.object({ emoteId: z.number().int().min(0).max(15) }),
};
export type ClientEvent = keyof typeof clientMessages;

// ---------- server → client ----------
export type RoomStatus = 'LOBBY' | 'READY_CHECK' | 'PLAYING' | 'CLOSED';

export interface RoomSettings {
  rulePreset: RulePreset;
  mapId: string;
  isPrivate: boolean;
  maxPlayers: number;
  stopOnFirstWinner: boolean;
}
export interface RoomSeat {
  seat: number;
  kind?: 'human' | 'bot';
  pid?: string;
  name?: string;
  level?: string;
  ready?: boolean;
  online?: boolean;
  empty?: 'open' | 'closed';
}
export interface RoomView {
  roomId: string;
  inviteCode: string;
  name: string;
  hostPid: string | null;
  status: RoomStatus;
  settings: RoomSettings;
  readyDeadline: number | null;
  matchId: string | null;
  seats: RoomSeat[];
}
export interface MatchMeta {
  matchId: string;
  seedHash: string;
  mapId: string;
  ruleConfig: MatchState['config'];
  seats: { seat: Seat; pid?: string; name: string; kind: 'human' | 'bot'; status: string; level?: string }[];
}
export interface TurnInfo {
  seat: Seat;
  phase: 'ROLL' | 'MOVE';
  dice: number | null;
  legal: number[];
  deadline: number | null;
  round: number;
}
export interface MatchEnded {
  matchId: string;
  ranking: Seat[];
  seed: string;
  reason: string;
  closesAt: number;
  scores: { seat: Seat; rank: number; captures: number; captured: number; sixes: number; distance: number }[];
}
