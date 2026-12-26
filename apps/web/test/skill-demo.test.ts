import { describe, expect, it } from 'vitest';
import { CHARACTERS, SKILLS } from '@ccn/engine';
import { demoLength, demoState, skillDemo } from '../src/skillDemo';

describe('minh họa tuyệt chiêu', () => {
  it.each(Object.values(CHARACTERS))('$name có kịch bản hợp lệ', (c) => {
    const demo = skillDemo(SKILLS[c.skill])!;
    expect(demo).not.toBeNull();
    const ids = demo.actors.map((a) => a.id);
    const length = demoLength(demo);
    for (let n = 0; n <= demo.steps.length; n++) {
      const { at } = demoState(demo, n);
      expect(Object.keys(at).sort()).toEqual([...ids].sort());
      for (const v of Object.values(at)) { expect(v).toBeGreaterThanOrEqual(-1); expect(v).toBeLessThan(length); }
    }
  });

  it('đẩy lùi theo số liệu trong skills.json', () => {
    const def = SKILLS['skill.earthquake'];
    const demo = skillDemo({ ...def, effects: [{ op: 'quake', range: 3, knockback: 9, shieldTurns: 1 }] })!;
    const end = demoState(demo, demo.steps.length).at;
    const start = demoState(demo, 0).at;
    expect(start.a - end.a).toBe(9);
    expect(start.b - end.b).toBe(9);
    expect(end.c).toBe(start.c);
  });

  it('ô rễ tốn gấp đôi điểm di chuyển', () => {
    const demo = skillDemo(SKILLS['skill.root_zone'])!;
    expect(demoState(demo, demo.steps.length).at.foe).toBe(5);
  });
});
