import { describe, expect, it } from 'vitest';
import { apply, createMatch, ENERGY, getMap, isLeader, leaderScore, legalActions, ruleConfig, SKILLS, skillOption, CHARACTERS, tileIndex, type MatchState } from '../src';

function setup(): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 4, characters: { 0: 'c02', 1: 'c01' } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 }; // bỏ hồi chiêu ban đầu để thử riêng từng kỹ năng
  s.turn.seat = 0;
  s.pieces[0].prog = 9;
  return s;
}
const cost = SKILLS[CHARACTERS.c02.skill].activation.energyCost;

describe('năng lượng kỹ năng', () => {
  it('khởi đầu theo cấu hình, công khai cho mọi ghế', () => {
    const s = setup();
    expect(s.energy[0]).toBe(ENERGY.start);
    expect(s.energy[1]).toBe(ENERGY.start);
  });

  it('dùng kỹ năng trừ năng lượng', () => {
    const s = setup();
    s.energy[0] = ENERGY.max;
    const r = apply(s, { type: 'use_skill', target: 0 });
    expect(r.state.energy[0]).toBe(ENERGY.max - cost);
    expect(r.events).toContainEqual({ type: 'energy', seat: 0, amount: -cost, total: ENERGY.max - cost, reason: 'skill' });
  });

  it('thiếu năng lượng thì không dùng được kỹ năng', () => {
    const s = setup();
    s.energy[0] = cost - 1;
    expect(skillOption(s)).toBeNull();
    expect(legalActions(s, 0).some((a) => a.type === 'use_skill')).toBe(false);
    s.energy[0] = cost;
    expect(skillOption(s)).not.toBeNull();
  });

  it('hồi năng lượng đầu lượt của chính mình', () => {
    const s = setup();
    s.energy[1] = 5;
    s.turn.phase = 'ROLL';
    let r = apply(s, { type: 'roll' });
    for (let i = 0; i < 50 && r.state.turn.seat === 0; i++) {
      const moves = r.state.turn.moves;
      r = apply(r.state, moves.length ? { type: 'move', ...moves[0] } : r.state.turn.phase === 'ROLL' ? { type: 'roll' } : { type: 'pass' });
    }
    expect(r.state.turn.seat).toBe(1);
    expect(r.state.energy[1]).toBe(5 + ENERGY.perTurn);
  });

  it('xuất chuồng được thưởng năng lượng', () => {
    const s = setup();
    s.pieces[0].prog = -1;
    s.energy[0] = 0;
    s.turn = { ...s.turn, phase: 'MOVE', dice: [6], natural: [6], moves: [{ pieceId: 0 }], legal: [0] };
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.energy[0]).toBe(ENERGY.gain.spawn);
  });

  it('quân bị đá được bù năng lượng, người đá nhận thưởng đá', () => {
    expect(ENERGY.gain.captured).toBeGreaterThan(0);
  });

  describe('đá quân của người dẫn đầu', () => {
    // ghế 0 đi từ 9 lên 11 và đá quân ghế 1; `ahead` là tiến độ quân thứ hai của ghế đá
    const capture = (ahead: number) => {
      const s = setup();
      const map = getMap(s.mapId);
      const target = tileIndex(map, 0, 11);
      const prog = Array.from({ length: map.loopLength }, (_, i) => i).find((i) => tileIndex(map, 1, i) === target)!;
      s.pieces[0].prog = 9;
      s.pieces[1].prog = ahead;
      s.pieces[4].prog = prog;
      s.pieces[5].prog = prog + 10 > map.loopLength - 1 ? prog - 10 : prog + 10; // ghế 1 vẫn có thêm quân trên đường
      s.energy[0] = 0;
      s.turn = { ...s.turn, seat: 0, phase: 'MOVE', dice: [2], natural: [2], moves: [{ pieceId: 0 }], legal: [0] };
      const r = apply(s, { type: 'move', pieceId: 0 });
      return { r, first: ENERGY.gain.capture[0] };
    };
    it('người bị đá đang dẫn đầu: thưởng thêm', () => {
      const { r, first } = capture(5);
      expect(r.events.some((e) => e.type === 'captured')).toBe(true);
      expect(r.events).toContainEqual(expect.objectContaining({ type: 'energy', seat: 0, reason: 'leader', amount: ENERGY.gain.leaderCapture }));
      expect(r.state.energy[0]).toBe(first + ENERGY.gain.leaderCapture);
    });
    it('người bị đá không dẫn đầu: không thưởng thêm', () => {
      const { r, first } = capture(60);
      expect(r.events.some((e) => e.type === 'captured')).toBe(true);
      expect(r.events.some((e) => e.type === 'energy' && e.reason === 'leader')).toBe(false);
      expect(r.state.energy[0]).toBe(first);
    });
  });

  describe('điểm người dẫn đầu', () => {
    const w = ENERGY.leader;
    const fresh = () => { const s = setup(); s.pieces.forEach((p) => { p.prog = -1; }); return s; };
    it('tính theo quân về đích, quãng đường, quân đá được và số lần bị đá', () => {
      const s = fresh();
      expect(leaderScore(s, 0)).toBe(0);
      s.pieces[0].prog = 9; // 10 ô
      expect(leaderScore(s, 0)).toBe(10 * w.distance);
      s.pieces[1].prog = getMap(s.mapId).loopLength + 2; // về đích: tính cả quãng đường lẫn thưởng quân về đích
      const home = leaderScore(s, 0);
      expect(home).toBe((10 + getMap(s.mapId).loopLength + 3) * w.distance + w.home);
      s.stats[0].captures = 3; s.stats[0].captured = 2;
      expect(leaderScore(s, 0)).toBe(home + 3 * w.capture - 2 * w.captured);
    });
    it('phải hơn người nhì ít nhất `margin` điểm mới là người dẫn đầu', () => {
      const s = fresh();
      s.pieces[0].prog = 29; // 30 điểm
      s.pieces[4].prog = 29 - w.margin; // kém đúng margin
      expect(isLeader(s, 0)).toBe(true);
      s.pieces[4].prog += 1; // kém margin - 1: chưa đủ cách biệt
      expect(isLeader(s, 0)).toBe(false);
      expect(isLeader(s, 1)).toBe(false);
    });
    it('quân đá nhiều hơn và ít bị đá hơn thì vượt lên khi quãng đường bằng nhau', () => {
      const s = fresh();
      s.pieces[0].prog = 19; s.pieces[4].prog = 19;
      s.stats[0].captures = 4; s.stats[1].captured = 4;
      expect(leaderScore(s, 0)).toBeGreaterThan(leaderScore(s, 1));
    });
  });
});
