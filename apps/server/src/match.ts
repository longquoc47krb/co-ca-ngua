// Vỏ Node của MatchController: seed an toàn + cam kết SHA-256, phát sự kiện vào phòng.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { MatchController, type MatchOptions, type MatchResult as CoreResult, type MatchSeat } from '@ccn/match';
import type { RulePreset } from '@ccn/engine';
import { config } from './config.js';

export type { ActionResult, ConnStatus, MatchSeat } from '@ccn/match';
export type MatchResult = CoreResult & { roomId: string };

export interface Emitter {
  toRoom(roomId: string, event: string, payload: unknown): void;
  toUser(userId: string, event: string, payload: unknown): void;
}

/** Phần của một trận cần lưu để dựng lại sau khi server khởi động lại. */
export interface RestoreData { seed: string; botSeed: number; actions: NonNullable<MatchOptions['restore']>['actions']; limitLeftMs: number | null }

export class MatchRuntime extends MatchController {
  constructor(
    id: string,
    roomId: string,
    seats: MatchSeat[],
    preset: RulePreset,
    stopOnFirstWinner: boolean,
    emitter: Emitter,
    onEnd: (r: MatchResult) => void,
    mapId?: string,
    items?: boolean,
    dice?: 1 | 2,
    onProgress?: () => void,
    restore?: RestoreData,
    teams?: boolean,
    arena?: string,
    teamNames?: [string | null, string | null],
    teamEmblems?: [string | null, string | null],
  ) {
    // seed 256-bit: cam kết SHA-256 gửi đầu trận không dò ngược được; seed được công bố khi hết trận
    const seed = restore?.seed ?? randomBytes(32).toString('hex');
    super({
      onProgress,
      restore: restore && { actions: restore.actions, limitLeftMs: restore.limitLeftMs ?? undefined },
      id, seats, preset, stopOnFirstWinner, mapId, seed, items, dice, teams, arena, teamNames, teamEmblems,
      seedHash: createHash('sha256').update(seed).digest('hex'),
      botSeed: restore?.botSeed ?? randomInt(2 ** 31),
      emit: (event, payload, perViewer) => {
        if (!perViewer) return emitter.toRoom(roomId, event, payload);
        // thông tin ẩn: gửi riêng từng người, không phát chung cho phòng
        for (const s of seats) if (s.userId) emitter.toUser(s.userId, event, perViewer(s.seat));
      },
      onEnd: (r) => onEnd({ ...r, roomId }),
      delay: config.delay,
      graceMs: config.graceSec * 1000,
      timeLimit: !config.fast,
    });
  }
}
