import { describe, expect, it } from 'vitest';
import { skillSchema } from '../../content/src/schema';
import { apply, CHARACTERS, createMatch, ENERGY, getMap, movablePieces, movesFor, ruleConfig, SKILLS, skillAtLevel, skillOf, type MatchState, type Seat } from '../src';

const chars = Object.values(CHARACTERS);

function withLevel(characterId: string, captures: number): MatchState {
  const s = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet'), seed: 3, items: false, characters: { 0: characterId, 1: 'c06' } });
  s.stats[0].captures = captures;
  return s;
}

describe('kỹ năng nhân vật mạnh lên theo cấp', () => {
  it('mỗi nhân vật có đủ 4 bậc nâng, bậc nào cũng có dòng mô tả', () => {
    for (const c of chars) {
      const levels = SKILLS[c.skill].levels;
      expect(levels, c.id).toHaveLength(4);
      for (const l of levels!) expect(l.text.length, c.id).toBeGreaterThan(0);
    }
  });

  it('kỹ năng ở mọi cấp vẫn hợp lệ theo schema', () => {
    for (const c of chars) for (let lv = 0; lv <= 4; lv++) {
      const def = skillAtLevel(SKILLS[c.skill], lv);
      expect(() => skillSchema.parse(def), `${c.id} cấp ${lv}`).not.toThrow();
    }
  });

  it('cấp 0 giữ nguyên, bậc nâng dồn lên và không đụng vào dữ liệu gốc', () => {
    const base = SKILLS['skill.earthquake'];
    const before = JSON.stringify(base);
    expect(skillAtLevel(base, 0)).toBe(base);
    const l1 = skillAtLevel(base, 1), l3 = skillAtLevel(base, 3), l9 = skillAtLevel(base, 9);
    expect((l1.effects[0] as { knockback: number }).knockback).toBe(7);
    expect((l1.effects[0] as { range: number }).range).toBe(3);
    expect((l3.effects[0] as { knockback: number }).knockback).toBe(8);
    expect((l3.effects[0] as { range: number }).range).toBe(4);
    expect(l3.activation.energyCost).toBe(36);
    expect(l9.activation.cooldownTurns).toBe(4);
    expect(JSON.stringify(base)).toBe(before);
  });

  it('không bậc nào làm kỹ năng yếu đi', () => {
    for (const c of chars) {
      const def = SKILLS[c.skill];
      for (let lv = 1; lv <= 4; lv++) {
        const a = skillAtLevel(def, lv - 1).activation, b = skillAtLevel(def, lv).activation;
        expect(b.cooldownTurns, c.id).toBeLessThanOrEqual(a.cooldownTurns);
        expect(b.energyCost, c.id).toBeLessThanOrEqual(a.energyCost);
      }
    }
  });

  it('skillOf trả về kỹ năng theo số quân đã đá của ghế', () => {
    const s = withLevel('c02', 0);
    expect(skillOf(s, 0)!.activation.energyCost).toBe(40);
    s.stats[0].captures = 4; // cấp 2 (mốc 2/4/7/10)
    expect((skillOf(s, 0)!.effects[0] as { range: number }).range).toBe(4);
    expect(skillOf(s, 1)!.activation.energyCost).toBe(SKILLS['skill.frost_domain'].activation.energyCost); // ghế kia vẫn cấp 0
  });

  it('lên cấp báo kỹ năng nào vừa mạnh lên', () => {
    const map = getMap('san-dinh');
    const sameTile = (seat: Seat, q: number) => (((map.players[0].spawnIndex + q - map.players[seat].spawnIndex) % 48) + 48) % 48;
    const s = withLevel('c02', 3);
    s.turn.seat = 0;
    s.pieces[0].prog = 5; s.pieces[1].prog = 60; s.pieces[4].prog = sameTile(1, 9);
    const roll = { dice: [4], natural: [4] };
    s.turn = { ...s.turn, seat: 0, phase: 'MOVE', ...roll, moves: movesFor(s, 0, roll), chain: 0, legal: movablePieces(s, 0, 4) };
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events).toContainEqual({ type: 'level_up', seat: 0, level: 2, cap: ENERGY.max + 2 * ENERGY.levels.capPerLevel, gain: [SKILLS['skill.earthquake'].levels![1].text] });
    expect((skillOf(r.state, 0)!.effects[0] as { range: number }).range).toBe(4);
  });
});
