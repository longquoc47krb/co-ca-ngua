import { describe, expect, it } from 'vitest';
import { MAPS, apply, chooseAction, createMatch, getMap, makeRng, ruleConfig, tileIndex, type MatchState, type Seat } from '../src';

/** Hai quân đồng đội cùng đứng một ô vòng ngoài (không tính ô an toàn và ô xuất phát). */
function allyStack(s: MatchState): string | null {
  const map = getMap(s.mapId), L = map.loopLength;
  const seen = new Map<number, number>();
  for (const p of s.pieces) {
    if (p.prog < 1 || p.prog >= L) continue;
    const t = tileIndex(map, p.seat as Seat, p.prog);
    if (map.tiles[t].type === 'safe') continue;
    const prev = seen.get(t);
    if (prev !== undefined && prev % 2 === p.seat % 2 && prev !== p.seat) return `ô ${t}: ghế ${prev} và ${p.seat}`;
    seen.set(t, p.seat);
  }
  return null;
}

describe('Phase 6: hồi quy và tương thích bản đồ', () => {
  it('bộ kiểm tra chồng ô thật sự phát hiện chồng (không phải test rỗng)', () => {
    const s = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig('chuan-viet', 1), teams: true }, seed: 1 });
    const map = getMap(s.mapId), L = map.loopLength;
    const tile = Array.from({ length: L }, (_, t) => t).find((t) => map.tiles[t].type !== 'safe' && t !== map.players[0].spawnIndex && t !== map.players[2].spawnIndex)!;
    s.pieces[0].prog = (tile - map.players[0].spawnIndex + L) % L;
    s.pieces[8].prog = (tile - map.players[2].spawnIndex + L) % L;
    expect(allyStack(s)).not.toBeNull();
    s.pieces[8].prog = -1;
    expect(allyStack(s)).toBeNull();
  });

  it('2v2 trên mọi bản đồ và số xúc xắc: không kẹt, không đồng đội chồng ô, người đã xong không có lượt', () => {
    for (const mapId of Object.keys(MAPS)) {
      for (const dice of [1, 2] as const) {
        for (const seed of [1, 2, 3]) {
          let s = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig('chuan-viet', dice), teams: true }, seed, mapId });
          const rng = makeRng(seed * 31);
          let n = 0;
          for (; n < 30_000 && s.status === 'playing'; n++) {
            expect(s.finishedSeats ?? []).not.toContain(s.turn.seat);
            s = apply(s, chooseAction(s, 'medium', rng)).state;
            const bad = allyStack(s);
            expect(bad, `${mapId}/${dice}/seed ${seed}: ${bad}`).toBeNull();
          }
          expect(s.status, `${mapId}/${dice}/seed ${seed}`).toBe('finished');
          expect([0, 1]).toContain(s.winnerTeam);
        }
      }
    }
  }, 240_000);

  it('1v1 và 4 người không bị ảnh hưởng: không có đội, không sinh sự kiện đội, có xếp hạng đủ người', () => {
    for (const seats of [[0, 2], [0, 1, 2], [0, 1, 2, 3]] as Seat[][]) {
      for (const seed of [1, 2, 3]) {
        let s = createMatch({ seats, config: ruleConfig('chuan-viet', 1), seed });
        const rng = makeRng(seed * 17);
        const types = new Set<string>();
        for (let n = 0; n < 30_000 && s.status === 'playing'; n++) {
          const r = apply(s, chooseAction(s, 'medium', rng));
          s = r.state;
          r.events.forEach((e) => types.add(e.type));
        }
        expect(s.status).toBe('finished');
        expect(s.winnerTeam ?? null).toBeNull();
        expect(types.has('player_completed')).toBe(false);
        expect(s.config.teams).toBeFalsy();
        expect(s.finishedSeats ?? []).toEqual([]);
      }
    }
  }, 120_000);
});
