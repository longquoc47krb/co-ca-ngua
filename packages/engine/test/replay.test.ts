import { createCipheriv } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  apply, chachaBlock, chooseMove, createMatch, ENGINE_VERSION, makeRng, replay, rollDie, RULE_PRESETS,
  seedState, viewFor, type ReplayRecord,
} from '../src';
import golden from './fixtures/golden-replay.json';

describe('RNG', () => {
  it('khối ChaCha20 khớp với bản cài đặt của OpenSSL', () => {
    const key = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
    for (const counter of [0, 1, 4096]) {
      const iv = Buffer.alloc(16);
      iv.writeUInt32LE(counter, 0);
      const expected = createCipheriv('chacha20', Buffer.from(key, 'hex'), iv).update(Buffer.alloc(64));
      const actual = Buffer.alloc(64);
      chachaBlock(key, counter).forEach((w, i) => actual.writeUInt32LE(w, i * 4));
      expect(actual.toString('hex')).toBe(expected.toString('hex'));
    }
  });

  it('xúc xắc phân bố đều 1–6', () => {
    let state = seedState(1);
    const count = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 60_000; i++) {
      const r = rollDie(state);
      state = r.state;
      count[r.value - 1]++;
    }
    for (const c of count) expect(Math.abs(c - 10_000)).toBeLessThan(500);
  });

  it('từ chối seed chuỗi không đủ 256 bit', () => {
    expect(() => seedState('abc')).toThrow();
  });

  it('view gửi cho client không chứa khóa RNG', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS.nhanh, seed: 'ab'.repeat(32) });
    expect(JSON.stringify(viewFor(s, 0))).not.toContain('ab'.repeat(32));
  });
});

describe('replay', () => {
  it('phát lại cho đúng trạng thái cuối của trận vừa chơi', () => {
    const config = RULE_PRESETS['chuan-viet'];
    let s = createMatch({ seats: [0, 1, 2, 3], config, seed: 'cd'.repeat(32) });
    const rng = makeRng(5);
    const record: ReplayRecord = { engineVersion: ENGINE_VERSION, seed: 'cd'.repeat(32), config, seats: [0, 1, 2, 3], mapId: s.mapId, actions: [] };
    while (s.status === 'playing') {
      const action = s.turn.phase === 'ROLL' ? { type: 'roll' as const } : { type: 'move' as const, pieceId: chooseMove(s, 'medium', rng) };
      record.actions.push({ action });
      s = apply(s, action).state;
    }
    expect(replay(record)).toEqual(s);
  });

  it('golden: bản ghi đã lưu vẫn cho cùng kết quả (nếu đỏ thì phải tăng ENGINE_VERSION)', () => {
    const s = replay(golden.record as ReplayRecord);
    expect({ ranking: s.ranking, turnCount: s.turnCount, moveCount: s.moveCount, stats: s.stats }).toEqual(golden.expected);
  });

  it('từ chối bản ghi khác phiên bản engine', () => {
    expect(() => replay({ ...(golden.record as ReplayRecord), engineVersion: 1 })).toThrow();
  });
});
