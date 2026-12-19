import { describe, expect, it } from 'vitest';
import { legacyOverrides } from './legacy';
import {
  apply, CHARACTERS, createMatch, filterEvents, legalActions, ruleConfig, SKILLS, skillOption, validateAction,
  type MatchState,
} from '../src';

/** Ghế 0 mang nhân vật `character`, đang tới lượt tung. */
function setup(character: string, progs: Record<number, number>): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 4, characters: { 0: character, 1: 'c01' }, skillOverrides: legacyOverrides({ 0: character, 1: 'c01' }) });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 }; // bỏ hồi chiêu ban đầu để thử riêng từng kỹ năng
  s.turn.seat = 0;
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  return s;
}

describe('tám nguyên tố', () => {
  it('mỗi nhân vật một kỹ năng riêng', () => {
    const skills = Object.values(CHARACTERS).map((c) => c.skill);
    expect(skills).toHaveLength(8);
    expect(new Set(skills).size).toBe(8);
    for (const id of skills) expect(SKILLS[id]).toBeDefined();
  });

  it('Rễ Cuốn: đối thủ không biết bẫy đặt ở đâu', () => {
    const r = apply(setup('c05', { 0: 9 }), { type: 'use_skill', target: 0, target2: 0 });
    expect(r.state.traps).toHaveLength(1);
    const other = filterEvents(r.events, 1);
    expect(other.find((e) => e.type === 'skill_used')).toMatchObject({ target: undefined });
    expect(other.some((e) => e.type === 'trap_placed')).toBe(false);
    expect(filterEvents(r.events, 0)).toEqual(r.events);
  });

  it('Đóng Băng: quân đối thủ bị ghi là đang ngủ', () => {
    const r = apply(setup('c06', { 0: 5, 4: 12 }), { type: 'use_skill', target: 4 });
    expect(r.state.effects).toEqual([{ kind: 'sleep', pieceId: 4, turns: 1 }]);
    expect(r.state.cooldowns[0]).toBe(SKILLS['skill.dong_bang'].activation.cooldownTurns);
  });

  it('Ảo Lửa: chọn đủ hai quân mới đổi được', () => {
    const s = setup('c08', { 0: 5, 4: 44 }); // quân 4 cách quân 0 ba ô phía trước
    expect(skillOption(s)!.targets2).toEqual({ 0: [4] });
    expect(legalActions(s, 0)).toContainEqual({ type: 'use_skill', target: 0, target2: 4 });
    expect(() => validateAction(s, 0, { type: 'use_skill', target: 0 })).toThrow();
    const r = apply(s, { type: 'use_skill', target: 0, target2: 4 });
    expect(r.events.map((e) => e.type)).toContain('swapped');
  });
});
