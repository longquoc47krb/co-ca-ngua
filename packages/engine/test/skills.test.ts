import { describe, expect, it } from 'vitest';
import { legacyOverrides } from './legacy';
import {
  apply, chooseAction, createMatch, legalActions, makeRng, movesFor, replay, contentHash, ENGINE_VERSION, RULE_PRESETS,
  skillOption, skillWhy, SKILLS, type Action, type MatchState, type Seat,
} from '../src';

function setRoll(s: MatchState, seat: Seat, d: number) {
  const roll = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
}

/** Trận 2 người, đặt sẵn quân và lượt của ghế 0. */
function setup(characters: Partial<Record<Seat, string>>, progs: Record<number, number>, dice?: number): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters, skillOverrides: legacyOverrides(characters) });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 }; // bỏ hồi chiêu ban đầu để thử riêng từng kỹ năng
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.turn.seat = 0;
  if (dice !== undefined) setRoll(s, 0, dice);
  return s;
}
const types = (events: { type: string }[]) => events.map((e) => e.type);

describe('khiên', () => {
  it('khiên hết khi tới lượt chủ', () => {
    // quân 4 của ghế 1 ở ô xuất quân của nó = prog 12 của ghế 0
    let s = setup({ 0: 'c02' }, { 0: 10, 4: 0 });
    expect(skillOption(s)!.targets).toEqual([0]);
    s = apply(s, { type: 'use_skill', target: 0 }).state;
    // tới lượt ghế 1: đáp được lên quân có khiên (xem khối 'khiên không chặn đường')
    s.pieces[5].prog = 45; // prog 45 của ghế 1 = ô 9 vòng, tức prog 9 của ghế 0
    setRoll(s, 1, 1);
    expect(s.turn.legal).toContain(5);
    // khiên kéo dài đúng số lượt khai trong content, tính theo lượt của chủ quân
    const turns = (SKILLS['skill.khien_men'].effects[0] as { turns: number }).turns;
    let r = apply(s, { type: 'move', pieceId: 4 });
    for (let back = 1; back < turns; back++) {
      expect(types(r.events)).not.toContain('shield_ended');
      let next = apply(r.state, { type: 'roll' }).state; // lượt của ghế 0
      setRoll(next, 1, 1);
      r = apply(next, { type: 'move', pieceId: next.turn.legal[0] });
    }
    expect(types(r.events)).toContain('shield_ended');
    expect(r.state.effects).toEqual([]);
  });

  it('một lượt chỉ dùng một lần và phải chờ hồi', () => {
    const s = setup({ 0: 'c02' }, { 0: 10, 1: 20 });
    const after = apply(s, { type: 'use_skill', target: 0 }).state;
    expect(skillOption(after)).toBeNull();
    expect(after.cooldowns[0]).toBe(SKILLS['skill.khien_men'].activation.cooldownTurns);
    expect(() => apply(after, { type: 'use_skill', target: 1 })).toThrow();
  });
});

describe('xúc xắc', () => {
  /** Ghế 0 (Phong) ở đầu lượt, chưa tung; ép mặt xúc xắc kế tiếp bằng cách dò RNG. */
  function withNext(face: number, progs: Record<number, number>): MatchState {
    for (let k = 0; k < 400; k++) {
      const s = setup({ 0: 'c01' }, progs);
      s.rng = { ...s.rng, counter: k };
      const r = apply(JSON.parse(JSON.stringify(s)), { type: 'roll' });
      const v = (r.events.find((e) => e.type === 'rolled') as any).values[0];
      if (v === face) return s;
    }
    throw new Error('không tìm được mặt ' + face);
  }

  it('Phong V3: chọn ±1 trước khi tung, áp dụng cho lần tung kế tiếp, không đổi được sau đó', () => {
    const s = withNext(3, { 0: 10 });
    expect(skillOption(s)!.targets).toEqual([-1, 1]);
    const used = apply(s, { type: 'use_skill', target: 1 });
    expect(used.state.turn.pendingDelta).toBe(1);
    expect(used.state.turn.phase).toBe('ROLL');
    const rolled = apply(used.state, { type: 'roll' });
    expect(rolled.state.turn).toMatchObject({ dice: [4], natural: [3], adjusted: true });
    expect(types(rolled.events)).toContain('die_changed');
    // sau khi biết kết quả không còn dùng được kỹ năng
    expect(skillOption(rolled.state)).toBeNull();
    const moved = apply(rolled.state, { type: 'move', pieceId: 0 });
    expect(moved.state.pieces[0].prog).toBe(14);
    expect(types(moved.events)).not.toContain('extra_turn');
  });

  it('Phong V3: giới hạn 1–6 và không có quân trên đường chạy thì không dùng được', () => {
    const six = withNext(6, { 0: 10 });
    const r = apply(apply(six, { type: 'use_skill', target: 1 }).state, { type: 'roll' });
    expect(r.state.turn.dice).toEqual([6]); // 6 + 1 vẫn là 6
    expect(skillOption(setup({ 0: 'c01' }, {}))).toBeNull(); // cả 4 quân trong chuồng xuất quân
  });

  it('Phong V3: không dùng điểm đã chỉnh để ra quân, lên chuồng hay tạo lượt thưởng', () => {
    // mặt gốc 5, +1 = 6: không ra quân được (quyền ra quân theo mặt gốc); chỉ quân 0 trên đường chạy đi được
    const s = withNext(5, { 0: 10 });
    const r = apply(apply(s, { type: 'use_skill', target: 1 }).state, { type: 'roll' });
    expect(r.state.turn.dice).toEqual([6]);
    expect(r.state.turn.legal).toEqual([0]);
    expect(r.state.turn.chain).toBe(0); // thưởng theo mặt gốc, không theo mặt 6 đã chỉnh
    // quân sát chuồng: +1 sẽ đẩy vào chuồng nên không hợp lệ → dùng kết quả gốc
    const home = withNext(3, { 0: 44 });
    const h = apply(apply(home, { type: 'use_skill', target: 1 }).state, { type: 'roll' });
    expect(h.state.turn.dice).toEqual([3]);
    expect(h.state.turn.adjusted).toBe(false);
    expect(types(h.events)).toContain('adjust_failed');
  });

  it('không có nước đi: còn kỹ năng thì chờ, bỏ lượt bằng pass', () => {
    let s = setup({ 0: 'c03' }, {});
    for (let i = 0; i < 50 && s.turn.seat === 0; i++) {
      s = apply(s, { type: 'roll' }).state;
      if (s.turn.phase === 'MOVE' && s.turn.moves.length === 0) break;
      s = setup({ 0: 'c03' }, {});
      s.rng = { ...s.rng, counter: i + 1 };
    }
    expect(legalActions(s, 0).map((a) => a.type)).toEqual(['pass', 'use_skill']);
    expect(apply(s, { type: 'pass' }).state.turn.seat).toBe(1);
    expect(types(apply(s, { type: 'use_skill' }).events)).toContain('rolled');
  });

  it('không được pass khi còn nước đi', () => {
    const s = setup({}, { 0: 10 }, 3);
    expect(() => apply(s, { type: 'pass' })).toThrow();
  });
});

describe('đẩy lùi', () => {
  it('lùi 4 ô, không đẩy vào ô đã có quân', () => {
    // quân 0 của ghế 0 ở ô 20; quân 5 (prog 14 = ô 26) lùi 4 sẽ trúng quân 6 nên không chọn được;
    // quân 7 (prog 30 = ô 42) ngoài tầm 8 ô nên cũng không chọn được
    const s = setup({ 0: 'c04' }, { 0: 20, 5: 14, 6: 10, 7: 30 });
    expect(skillOption(s)!.targets).toEqual([6]);
    const r = apply(s, { type: 'use_skill', target: 6 });
    expect(r.state.pieces[6].prog).toBe(6);
    expect(r.events).toContainEqual({ type: 'pushed', seat: 1, pieceId: 6, from: 10, to: 6, path: [9, 8, 7, 6] });
    expect(r.state.turn).toMatchObject({ seat: 0, phase: 'ROLL' });
  });
});

describe('cặp quân với kỹ năng', () => {
  it('không đẩy lùi được quân đứng thành cặp', () => {
    const s = setup({ 0: 'c04' }, { 0: 20, 4: 10, 5: 10, 6: 16 });
    expect(skillOption(s)!.targets).toEqual([6]);
  });
});

describe('trận có nhân vật', () => {
  it('bot chơi hết trận, mỗi ô không quá ba quân một màu, phát lại đúng kết quả', () => {
    const characters = { 0: 'c01', 1: 'c02', 2: 'c03', 3: 'c04' } as const;
    const config = RULE_PRESETS['chuan-viet'];
    let s = createMatch({ seats: [0, 1, 2, 3], config, seed: 7, characters });
    const rng = makeRng(3);
    const actions: { action: Action }[] = [];
    const used = new Set<string>();
    while (s.status === 'playing' && actions.length < 20_000) {
      const action = chooseAction(s, 'medium', rng);
      const r = apply(s, action);
      for (const e of r.events) if (e.type === 'skill_used') used.add(e.skillId);
      actions.push({ action });
      s = r.state;
      for (const p of s.pieces) if (p.prog >= 0) expect(s.pieces.filter((o) => o.seat === p.seat && o.prog === p.prog).length).toBeLessThanOrEqual(3);
    }
    expect(s.status).toBe('finished');
    expect(used.size).toBeGreaterThanOrEqual(3);
    const again = replay({
      engineVersion: ENGINE_VERSION, seed: 7, config, seats: [0, 1, 2, 3], mapId: s.mapId,
      characters, contentHash: contentHash(s.mapId, Object.values(characters)), actions,
    });
    expect(again.ranking).toEqual(s.ranking);
    expect(again.pieces).toEqual(s.pieces);
  });
});

describe('lý do chưa dùng được kỹ năng', () => {
  it('nói rõ vì sao thay vì im lặng', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: 'c02', 1: 'c01' } });
    s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
    s.energy = { 0: 100, 1: 100, 2: 100, 3: 100 };
    s.turn = { ...s.turn, seat: 0 };
    expect(skillWhy(s)).toBe('cần quân trên đường đua');
    s.pieces[0].prog = 5;
    expect(skillWhy(s)).toBeNull(); // dùng được thì không có lý do
    s.cooldowns[0] = 2;
    expect(skillWhy(s)).toBe('hồi chiêu còn 2 lượt');
    s.cooldowns[0] = 0; s.energy[0] = 0;
    expect(skillWhy(s)).toMatch(/^thiếu năng lượng/);
    s.energy[0] = 100; s.turn = { ...s.turn, phase: 'MOVE' };
    expect(skillWhy(s)).toBe('dùng trước khi tung');
  });
});

describe('khiên không chặn đường', () => {
  it('đi vào đúng ô: không đá được, khiên vỡ, hai quân đứng chung', () => {
    const s = setup({}, { 0: 10, 4: 1 }); // quân 4 của ghế 1 ở ô 13 vòng
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 2 });
    setRoll(s, 0, 3);
    expect(s.turn.legal).toContain(0);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[0].prog).toBe(13);
    expect(r.state.pieces[4].prog).toBe(1);
    expect(types(r.events)).toContain('shield_ended');
    expect(types(r.events)).not.toContain('captured');
  });
});
