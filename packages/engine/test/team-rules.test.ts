import { describe, expect, it } from 'vitest';
import { apply, chooseAction, createMatch, getMap, makeRng, ruleConfig, type MatchState, type Seat } from '../src';
import { rewindTarget } from '../src/skills';

const MAP = getMap('san-dinh');
const L = MAP.loopLength;
const at = (seat: Seat, tile: number) => (tile - MAP.players[seat].spawnIndex + L) % L;

describe('2v2 Phase 2: luật đội', () => {
  it('lùi về vị trí cũ không đứng chung ô với quân đồng đội', () => {
    const s: MatchState = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig('chuan-viet'), teams: true }, seed: 1 });
    s.pieces[0].prog = at(0, 20);
    s.hist[0] = [[], [at(0, 14), -1, -1, -1]];
    expect(rewindTarget(s, s.pieces[0], 1)).toBe(at(0, 14));
    s.pieces[8].prog = at(2, 14); // đồng đội đang đứng ở chỗ cũ
    expect(rewindTarget(s, s.pieces[0], 1)).toBeNull();
    s.pieces[8].prog = -1;
    expect(rewindTarget(s, s.pieces[0], 1)).toBe(at(0, 14));
  });

  it('ô an toàn vẫn đứng chung được kể cả với đồng đội (luật hiện có, không thêm cơ chế chồng quân)', () => {
    const s: MatchState = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig('chuan-viet'), teams: true }, seed: 1 });
    s.pieces[0].prog = at(0, 20);
    s.hist[0] = [[], [at(0, 12), -1, -1, -1]];
    s.pieces[8].prog = at(2, 12);
    expect(rewindTarget(s, s.pieces[0], 1)).toBe(at(0, 12));
  });

  it('không có người chơi đã xong lượt nào được tới lượt; trận luôn kết thúc (không kẹt do đồng đội)', () => {
    let finished = 0;
    for (const [preset, dice] of [['chuan-viet', 1], ['nhanh', 1], ['chuan-viet', 2]] as const) {
      for (const seed of [1, 2, 3, 4]) {
        let s = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig(preset, dice), teams: true }, seed });
        const rng = makeRng(seed);
        let n = 0;
        for (; n < 20_000 && s.status === 'playing'; n++) {
          expect(s.finishedSeats ?? []).not.toContain(s.turn.seat);
          s = apply(s, chooseAction(s, 'medium', rng)).state;
        }
        expect(s.status, `${preset}/${dice} seed ${seed} chưa kết thúc sau ${n} hành động`).toBe('finished');
        // đội thắng đủ 8/8 quân (trừ khi hết giờ/bỏ cuộc: ở đây không có)
        if (s.endReason === 'all-done') {
          const win = s.winnerTeam!;
          const home = s.pieces.filter((p) => p.seat % 2 === win && p.prog >= L - 1 + s.config.winMinStep).length;
          expect(home).toBe(8);
        }
        finished++;
      }
    }
    expect(finished).toBe(12);
  }, 180_000);
});
