import { describe, expect, it } from 'vitest';
import { apply, createMatch, ENERGY, legalActions, ruleConfig, SKILLS, skillOption, CHARACTERS, type MatchState } from '../src';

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
    const r = apply(setup(), { type: 'use_skill', target: 0 });
    expect(r.state.energy[0]).toBe(ENERGY.start - cost);
    expect(r.events).toContainEqual({ type: 'energy', seat: 0, amount: -cost, total: ENERGY.start - cost, reason: 'skill' });
  });

  it('thiếu năng lượng thì không dùng được kỹ năng', () => {
    const s = setup();
    s.energy[0] = cost - 1;
    expect(skillOption(s)).toBeNull();
    expect(legalActions(s, 0).some((a) => a.type === 'use_skill')).toBe(false);
    s.energy[0] = cost;
    expect(skillOption(s)).not.toBeNull();
  });

  it('năng lượng không tự hồi theo lượt', () => {
    const s = setup();
    s.energy[1] = 5;
    s.turn.phase = 'ROLL';
    let r = apply(s, { type: 'roll' });
    for (let i = 0; i < 50 && r.state.turn.seat === 0; i++) {
      const moves = r.state.turn.moves;
      r = apply(r.state, moves.length ? { type: 'move', ...moves[0] } : r.state.turn.phase === 'ROLL' ? { type: 'roll' } : { type: 'pass' });
    }
    expect(r.state.turn.seat).toBe(1);
    expect(r.state.energy[1]).toBe(5);
  });

  it('xuất chuồng không cho năng lượng', () => {
    const s = setup();
    s.pieces[0].prog = -1;
    s.energy[0] = 0;
    s.turn = { ...s.turn, phase: 'MOVE', dice: [6], natural: [6], moves: [{ pieceId: 0 }], legal: [0] };
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.energy[0]).toBe(0);
  });
});
