import { describe, expect, it } from 'vitest';
import { STATUSES } from '@ccn/content';
import { allied, apply, chooseAction, createMatch, itemOptions, makeRng, ruleConfig, skillOption, CHARACTERS, type Action, type GameEvent, type MatchState, type Seat } from '../src';

const IDS = Object.keys(CHARACTERS);
const owner = (s: MatchState, pieceId: number) => s.pieces[pieceId].seat;
/** Quân của đồng đội (không phải của chính người ra tay). */
const isMate = (s: MatchState, actor: Seat, pieceId: number) => owner(s, pieceId) !== actor && allied(s, actor, owner(s, pieceId));

/** Mọi tác động gây hại lên đồng đội đều là vi phạm. `before` là trạng thái trước khi hành động. */
export function harmToMates(before: MatchState, actor: Seat, events: GameEvent[]): string[] {
  const bad: string[] = [];
  for (const e of events) {
    if (e.type === 'status_applied' && STATUSES[e.status]?.category === 'debuff' && isMate(before, actor, e.pieceId)) bad.push(`debuff ${e.status} lên quân đồng đội ${e.pieceId}`);
    if (e.type === 'slept' && isMate(before, actor, e.pieceId)) bad.push(`ngủ quân đồng đội ${e.pieceId}`);
    if (e.type === 'captured' && e.seat === actor && allied(before, actor, e.victimSeat) && e.victimSeat !== actor) bad.push('đá quân đồng đội');
    if (e.type === 'pushed' && isMate(before, actor, e.pieceId)) bad.push(`đẩy quân đồng đội ${e.pieceId}`);
    if (e.type === 'swapped' && (isMate(before, actor, e.pieceId) || isMate(before, actor, e.otherId))) bad.push('hoán đổi với quân đồng đội');
    if (e.type === 'item_changed' && e.victim !== undefined && e.victim !== actor && allied(before, actor, e.victim)) bad.push(`${e.kind} vật phẩm của đồng đội`);
    if (e.type === 'energy' && (e.reason === 'stolen') && allied(before, actor, e.seat) && e.seat !== actor) bad.push('rút năng lượng đồng đội');
    if (e.type === 'lightning_chain' && [...e.targets, ...(e.blockedBy !== undefined ? [e.blockedBy] : [])].some((id) => isMate(before, actor, id))) bad.push('sét lan sang đồng đội');
    if (e.type === 'kick_blocked' && e.attacker === actor && allied(before, actor, e.seat) && e.seat !== actor) bad.push('đá quân đồng đội (bị khiên đỡ)');
  }
  return bad;
}

describe('Target Resolver: không gây hại đồng đội (fuzz kỹ năng + vật phẩm)', () => {
  it('mọi kỹ năng/vật phẩm bất kỳ của 8 nhân vật không gây hại cho đồng minh', () => {
    const used = { skill: new Set<string>(), item: new Set<string>() };
    for (let seed = 1; seed <= 24; seed++) {
      const chars: Record<number, string> = {};
      for (let i = 0; i < 4; i++) chars[i] = IDS[(seed + i * 3) % IDS.length];
      let s = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig('nhanh'), teams: true }, seed, items: true, characters: chars });
      const rng = makeRng(seed * 31);
      const pick = <T,>(a: T[]) => a[Math.floor(rng() * a.length)];
      for (let n = 0; n < 4000 && s.status === 'playing'; n++) {
        const actor = s.turn.seat;
        let action: Action | null = null;
        if (rng() < 0.6 && s.turn.phase === 'ROLL') {
          const sk = skillOption(s);
          const its = itemOptions(s);
          const choices: Action[] = [];
          if (sk) for (const t of sk.targets ?? [undefined]) for (const t2 of (t !== undefined && sk.targets2?.[t]) || [undefined]) choices.push({ type: 'use_skill', target: t, target2: t2 });
          for (const o of its) for (const t of o.targets ?? [undefined]) for (const t2 of (t !== undefined && o.targets2?.[t]) || [undefined]) choices.push({ type: 'use_item', slot: o.slot, target: t, target2: t2 });
          if (choices.length) action = pick(choices);
        }
        action ??= chooseAction(s, 'medium', rng);
        const before = s;
        let res;
        try { res = apply(s, action); } catch { res = apply(s, chooseAction(s, 'medium', rng)); }
        for (const e of res.events) { if (e.type === 'skill_used') used.skill.add(e.skillId); if (e.type === 'item_used' && e.itemId) used.item.add(e.itemId); }
        const bad = harmToMates(before, actor, res.events);
        expect(bad, `seed ${seed} ghế ${actor} hành động ${JSON.stringify(action)}`).toEqual([]);
        s = res.state;
      }
    }
    // bảo đảm test thật sự chạm tới các kỹ năng và nhiều vật phẩm
    expect(used.skill.size).toBeGreaterThanOrEqual(7);
    expect(used.item.size).toBeGreaterThanOrEqual(20);
  }, 240_000);
});
