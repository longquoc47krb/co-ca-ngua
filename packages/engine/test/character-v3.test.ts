// Character Rework V3: tám kỹ năng mới (Phong Hành, Phản Chấn, Song Mệnh, Lôi Điện Liên Hoàn, Vùng Cấm, Hàn Ấn, Thủy Ảnh, Hỏa Long Xung Kích).
import { describe, expect, it } from 'vitest';
import { CHARACTERS, SKILLS } from '@ccn/content';
import { apply, createMatch, ENERGY, legalActions, movesFor, RULE_PRESETS, skillOption, targetProg, type GameEvent, type MatchState, type Seat } from '../src';

const L = 48;
const SP = [7, 19, 31, 43];
/** prog của ghế `seat` khi đứng trên cùng ô vòng với quân ghế 0 ở prog `q`. */
const sameTile = (seat: Seat, q: number) => (((SP[0] + q - SP[seat]) % L) + L) % L;

function setup(c0: string, progs: Record<number, number>, c1 = 'c01'): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: c0, 1: c1 } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
  s.energy = { 0: 100, 1: 100, 2: 100, 3: 100 }; // mỗi kỹ năng tốn 50 năng lượng
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.turn = { ...s.turn, seat: 0 };
  return s;
}
const OLD: Record<string, string> = { c02: 'skill.stone_retribution', c03: 'skill.dual_fate' };
function old(c0: string, progs: Record<number, number>): MatchState {
  const s = setup(c0, progs);
  s.skillOverrides = { 0: OLD[c0] };
  return s;
}
/** Đặt ghế `seat` vào pha đi quân với xúc xắc đã biết. */
function give(s: MatchState, seat: Seat, d: number): MatchState {
  const roll = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, chain: 0, priorChain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))], skillUsed: false, used: [], main: true, adjusted: false, reverse: false };
  return s;
}
const types = (events: GameEvent[]) => events.map((e) => e.type);
const use = (s: MatchState, target?: number, target2?: number) => apply(s, { type: 'use_skill', target, target2 });

describe('V3: bảng thông số', () => {
  it('hồi chiêu, giờ dùng và chi phí đúng cấu hình', () => {
    const cd: Record<string, number> = { c01: 5, c02: 5, c03: 8, c04: 4, c05: 3, c06: 4, c07: 4, c08: 6 };
    const cost: Record<string, number> = { c01: 40, c02: 40, c03: 50, c04: 30, c05: 30, c06: 30, c07: 40, c08: 60 };
    for (const [id, n] of Object.entries(cd)) {
      const skill = SKILLS[CHARACTERS[id].skill];
      expect(skill.activation.cooldownTurns, id).toBe(n);
      expect(skill.activation.energyCost, id).toBe(cost[id]);
      expect(skill.activation.mainTurnOnly, id).toBe(true);
    }
  });
  it('kỹ năng không dùng được trong lượt thưởng', () => {
    const s = give(setup('c08', { 0: 10 }), 0, 6);
    s.turn.main = false;
    expect(skillOption(s)).toBeNull();
  });
});

describe('V4: Phong — Phong Hành', () => {
  const run = (progs: Record<number, number>, extra: number) => {
    const used = use(give(setup('c01', progs), 0, 3), 0, extra).state;
    return apply(used, { type: 'move', pieceId: 0 });
  };
  const captured = (events: GameEvent[]) => events.filter((e) => e.type === 'captured').map((e) => (e as { pieceId: number }).pieceId);
  it('đoạn thêm lên được chuồng', () => {
    const s = give(setup('c01', { 0: L - 4 }), 0, 3);
    s.gates = { 0: { pieceId: 0, turn: 1 } }; // đi ngang cổng nên cổng phải mở sẵn
    const r = apply(use(s, 0, 2).state, { type: 'move', pieceId: 0 }); // đi thường tới ô cuối đường rồi thêm 2 bậc
    expect(r.state.pieces[0].prog).toBeGreaterThan(L - 1);
    expect(types(r.events)).toContain('entered_home');
  });
  it('đi thường rồi tiến thêm 1–2 ô', () => {
    const r = run({ 0: 10 }, 2);
    expect(r.state.pieces[0].prog).toBe(15);
    expect(r.events.filter((e) => e.type === 'moved').map((e) => (e as { kind?: string }).kind)).toEqual([undefined, 'stride']);
  });
  it('đoạn thêm đá được quân ở ô đích', () => {
    expect(captured(run({ 0: 10, 4: sameTile(1, 15) }, 2).events)).toEqual([4]);
  });
  it('nước thường đã đá thì đoạn thêm không đá nữa', () => {
    const s = give(setup('c01', { 0: 10, 4: sameTile(1, 13), 5: sameTile(1, 15) }), 0, 3);
    expect(skillOption(s)!.targets2![0]).toEqual([1]); // ô +2 có quân: không tới được
    expect(captured(apply(use(s, 0, 1).state, { type: 'move', pieceId: 0 }).events)).toEqual([4]);
  });
  it('không kết thúc trên quân có khiên; không dùng để xuất quân', () => {
    const s = give(setup('c01', { 0: 10, 4: sameTile(1, 15) }), 0, 3);
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 1 });
    expect(skillOption(s)!.targets2![0]).toEqual([1]);
    expect(skillOption(give(setup('c01', {}), 0, 6))).toBeNull();
  });
});

describe('Phản Chấn (bản thử nghiệm)', () => {
  it('đá quân được bảo vệ: khiên vỡ, quân tấn công bật lùi 2 ô, quân Thạch đứng yên', () => {
    let s = old('c02', { 0: 10, 4: sameTile(1, 7) });
    s = use(s, 0).state;
    expect(s.effects.find((e) => e.kind === 'shield')).toMatchObject({ pieceId: 0, turns: 2, amount: 2 });
    give(s, 1, 3);
    expect(s.turn.moves.some((m) => m.pieceId === 4)).toBe(true); // vẫn được tới ô để tấn công
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(types(r.events)).toContain('counter_strike');
    expect(types(r.events)).not.toContain('captured');
    expect(r.state.pieces[0].prog).toBe(10);
    expect(r.state.pieces[4].prog).toBe(sameTile(1, 10) - 2);
    expect(r.state.effects.some((e) => e.kind === 'shield')).toBe(false);
  });
  it('khiên chỉ chặn một lần và không phản chấn lần sau', () => {
    let s = old('c02', { 0: 10, 4: sameTile(1, 7), 5: sameTile(1, 6) });
    s = use(s, 0).state;
    give(s, 1, 3);
    s = apply(s, { type: 'move', pieceId: 4 }).state;
    give(s, 1, 4);
    const r = apply(s, { type: 'move', pieceId: 5 });
    expect(types(r.events)).toContain('captured');
  });
});

describe('Song Mệnh (bản thử nghiệm)', () => {
  it('tung hai kết quả độc lập, chỉ kết quả được chọn có hiệu lực', () => {
    const s = old('c03', { 0: 10 });
    const r = use(s);
    const rolled = r.events.find((e) => e.type === 'fate_rolled') as Extract<GameEvent, { type: 'fate_rolled' }>;
    expect(rolled.options).toHaveLength(2);
    expect(r.state.cooldowns[0]).toBe(6);
    expect(legalActions(r.state, 0)).toEqual([{ type: 'pick_fate', index: 0 }, { type: 'pick_fate', index: 1 }]);
    expect(() => apply(r.state, { type: 'roll' })).toThrow();
    const picked = apply(r.state, { type: 'pick_fate', index: 1 });
    expect(picked.events.find((e) => e.type === 'rolled')).toMatchObject({ values: rolled.options[1] });
    expect(picked.state.turn.fate).toBeUndefined();
    expect(() => apply(picked.state, { type: 'pick_fate', index: 0 })).toThrow();
  });
  it('không kết hợp với vật phẩm chỉnh/tung lại xúc xắc trong cùng lượt', () => {
    const s = old('c03', { 0: 10 });
    s.turn.used = ['die_mod'];
    expect(skillOption(s)).toBeNull();
  });
});

describe('V3: Lôi — Lôi Điện Liên Hoàn', () => {
  const chain = (extra?: (s: MatchState) => void) => {
    const s = setup('c04', { 0: 30, 4: sameTile(1, 34), 5: sameTile(1, 36), 6: sameTile(1, 38) });
    extra?.(s);
    return s;
  };
  it('mục tiêu đầu lùi 5, sét lan sang hai quân gần nhất lùi 4 và 3', () => {
    const s = chain();
    const before = [4, 5, 6].map((i) => s.pieces[i].prog);
    const r = use(s, 0, 4);
    expect(r.events.find((e) => e.type === 'lightning_chain')).toMatchObject({ source: 0, targets: [4, 5, 6] });
    expect([4, 5, 6].map((i) => before[i - 4] - r.state.pieces[i].prog)).toEqual([5, 4, 3]);
    expect(types(r.events)).not.toContain('captured');
  });
  it('chủ các quân trúng sét bị Câm lặng 1 vòng (mỗi người một lần), người tung thì không', () => {
    const s = setup('c04', { 0: 30, 4: sameTile(1, 34), 5: sameTile(1, 36) });
    const r = use(s, 0, 4);
    const silenced = r.state.effects.filter((e) => e.kind === 'silence');
    expect(silenced).toHaveLength(1); // hai quân của cùng một chủ: chỉ Câm lặng một lần, người tung thì không
    expect(r.events.filter((e) => e.type === 'status_applied' && (e as { status: string }).status === 'silence')).toHaveLength(1);
  });
  it('quân trúng sét có khiên thì chủ không bị Câm lặng', () => {
    const s = chain((x) => x.effects.push({ kind: 'shield', pieceId: 4, turns: 1 }));
    const r = use(s, 0, 4);
    expect(r.state.effects.some((e) => e.kind === 'silence')).toBe(false);
  });
  it('khiên ngắt chuỗi: các quân trước vẫn chịu, quân có khiên và các quân sau thì không', () => {
    const s = chain((x) => x.effects.push({ kind: 'shield', pieceId: 5, turns: 1 }));
    const before = [4, 5, 6].map((i) => s.pieces[i].prog);
    const r = use(s, 0, 4);
    expect([4, 5, 6].map((i) => before[i - 4] - r.state.pieces[i].prog)).toEqual([5, 0, 0]);
    expect(r.state.effects.some((e) => e.kind === 'shield')).toBe(false);
  });
  it('chỉ nhắm quân trong tầm 6 ô', () => {
    const s = setup('c04', { 0: 30, 4: sameTile(1, 37) });
    expect(skillOption(s)).toBeNull();
    const near = setup('c04', { 0: 30, 4: sameTile(1, 36) });
    expect(skillOption(near)!.targets2![0]).toEqual([4]);
  });
});

describe('V4: Mộc — Vạn Mộc Cấm Địa', () => {
  // lệch 0 (mã 4): 4 ô prog ghế 0 = 20–23; quân Mộc đã đi khỏi vùng
  const zone = () => {
    const s = use(setup('c05', { 0: 20 }), 0, 4).state;
    s.pieces[0].prog = 40;
    return s;
  };
  it('tạo vùng 4 ô, 2 vòng, hồi 4', () => {
    const s = zone();
    expect(s.zones[0]).toMatchObject({ owner: 0, cost: 2, turns: 3 });
    expect(s.zones[0].tiles).toHaveLength(4);
    expect(s.cooldowns[0]).toBe(3);
  });
  it('mỗi ô rễ tốn 2 điểm của đối thủ, hết điểm thì dừng; vùng không mất', () => {
    const s = zone();
    s.pieces[4].prog = sameTile(1, 18);
    give(s, 1, 4); // ô thường (1) + ô rễ (2), còn 1 điểm không đủ vào ô rễ kế
    expect(targetProg(s, s.pieces[4])).toBe(sameTile(1, 20));
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(r.state.zones).toHaveLength(1);
  });
  it('không đủ điểm cho ô rễ đầu tiên thì quân không đi được; quân Mộc đi bình thường', () => {
    const s = zone();
    s.pieces[4].prog = sameTile(1, 19);
    give(s, 1, 1);
    expect(targetProg(s, s.pieces[4])).toBeNull();
    s.pieces[0].prog = 19;
    give(s, 0, 3);
    expect(targetProg(s, s.pieces[0])).toBe(22);
  });
});

describe('V4: Băng — Băng Vực', () => {
  const field = () => use(setup('c06', { 0: 10, 4: sameTile(1, 13), 5: sameTile(1, 17), 6: sameTile(1, 21), 7: sameTile(1, 25), 8: sameTile(2, 36) }), 0).state;
  it('quân đối thủ gần nhất đứng im 2 lượt; các quân sau vẫn chậm theo khoảng cách 60% (≤12) / 30% (≤18), ngoài 18 ô thì không', () => {
    const s = field();
    expect(s.effects.filter((e) => e.kind === 'sleep').map((e) => [e.pieceId, e.turns])).toEqual([[4, 2]]);
    expect(s.effects.filter((e) => e.kind === 'frost_mark').map((e) => [e.pieceId, e.amount])).toEqual([[5, 60], [6, 60], [7, 30]]);
    expect(s.effects.some((e) => e.pieceId === 8)).toBe(false);
  });
  it('quân gần nhất đóng băng không đi được', () => {
    const s = field();
    give(s, 1, 3);
    expect(s.turn.legal ?? []).not.toContain(4);
  });
  it('làm tròn xuống, tối thiểu 1 ô, vẫn còn sau nước đi (hết theo thời gian)', () => {
    let s = field();
    give(s, 1, 3);
    expect(targetProg(s, s.pieces[5])).toBe(s.pieces[5].prog + 1); // 3 × 40% = 1,2
    give(s, 1, 6);
    expect(targetProg(s, s.pieces[7])).toBe(s.pieces[7].prog + 4); // 6 × 70% = 4,2
    s = apply(s, { type: 'move', pieceId: 5 }).state;
    expect(s.effects.some((e) => e.kind === 'frost_mark' && e.pieceId === 5)).toBe(true);
  });
  it('quân có khiên không bị chậm nhưng mất khiên', () => {
    const s = setup('c06', { 0: 10, 4: sameTile(1, 13) });
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 1 });
    const r = use(s, 0);
    expect(r.state.effects.some((e) => e.kind === 'frost_mark' || e.kind === 'shield')).toBe(false);
  });
});

describe('V4: Thạch — Địa Chấn', () => {
  it('đẩy lùi 6 ô mọi đối thủ trong 3 ô trước sau, quân Thạch nhận khiên', () => {
    const s = setup('c02', { 0: 20, 4: sameTile(1, 22), 5: sameTile(1, 18), 6: sameTile(1, 25) });
    const before = [4, 5, 6].map((i) => s.pieces[i].prog);
    const r = use(s, 0);
    expect([4, 5, 6].map((i, k) => before[k] - r.state.pieces[i].prog)).toEqual([6, 6, 0]);
    expect(r.state.effects.find((e) => e.kind === 'shield')).toMatchObject({ pieceId: 0, turns: 1 });
    expect(r.state.cooldowns[0]).toBe(5);
  });
  it('quân có khiên đỡ cú đẩy và mất khiên ngay', () => {
    const s = setup('c02', { 0: 20, 4: sameTile(1, 22) });
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 1 });
    const before = s.pieces[4].prog;
    const r = use(s, 0);
    expect(r.state.pieces[4].prog).toBe(before);
    expect(r.state.effects.some((e) => e.kind === 'shield' && e.pieceId === 4)).toBe(false);
  });
});

describe('V4: Thủy — Nộ Hải / Thủy Ảnh', () => {
  it('Nộ Hải: chọn đối thủ trong 8 ô phía trước, đẩy lùi 5', () => {
    const s = setup('c07', { 0: 10, 4: sameTile(1, 18) });
    const before = s.pieces[4].prog;
    const r = use(s, 4);
    expect(before - r.state.pieces[4].prog).toBe(5);
    expect(r.state.cooldowns[0]).toBe(4);
  });
  it('Thủy Ảnh: bị đá thì tới ô trống xa nhất trong 3 ô phía trước', () => {
    const s = use(setup('c07', { 0: 20, 4: sameTile(1, 17) }), 0).state;
    expect(s.effects.find((e) => e.kind === 'water_phantom')).toMatchObject({ pieceId: 0, turns: 2, amount: 3 });
    give(s, 1, 3);
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(types(r.events)).toContain('phantom_relocated');
    expect(types(r.events)).not.toContain('captured');
    expect(r.state.pieces[0].prog).toBe(23);
  });
});

describe('V4: Vân — Thiên Mệnh', () => {
  it('chỉnh một viên ±1 trong 1–6; số mới được xuất chuồng nhưng không thêm lượt', () => {
    const s = give(setup('c03', {}), 0, 5);
    s.energy[0] = 50;
    expect(skillOption(s)!.targets).toContain(1);
    const used = use(s, 1).state;
    expect(used.turn.dice).toEqual([6]);
    const r = apply(used, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[0].prog).toBe(0);
    expect(r.state.turn.seat).toBe(1);
  });
});

describe('V3: Hỏa — Hỏa Long Xung Kích', () => {
  it('lao tới đá quân đối thủ trong tầm điểm xúc xắc, rồi đi tiếp phần điểm còn lại', () => {
    const s = give(setup('c08', { 0: 10, 4: sameTile(1, 14) }), 0, 6);
    const r = use(s, 0, 4);
    expect(r.events.find((e) => e.type === 'moved')).toMatchObject({ kind: 'dash', from: 10, to: 14 });
    expect(types(r.events)).toContain('captured');
    expect(r.events.filter((e) => e.type === 'moved').map((e) => ({ from: (e as { from: number }).from, to: (e as { to: number }).to }))).toEqual([{ from: 10, to: 14 }, { from: 14, to: 16 }]); // tung 6, cách 4 → còn 2
    expect(r.state.pieces[0].prog).toBe(16);
    expect(r.state.pieces[4].prog).toBe(-1);
    expect(r.state.cooldowns[0]).toBe(6);
    expect(r.state.turn).toMatchObject({ seat: 0, phase: 'ROLL' }); // đá được thì tung tiếp
  });
  it('đá bằng kỹ năng ở lần thứ 3 liên tiếp ra mặt thêm lượt: chuỗi về 0, không mất lượt, tung tiếp', () => {
    const s = give(setup('c08', { 0: 10, 4: sameTile(1, 14) }), 0, 6);
    s.turn.chain = 3; s.turn.priorChain = 2;
    const r = use(s, 0, 4);
    expect(types(r.events)).toContain('captured');
    expect(types(r.events)).not.toContain('triple_extra');
    expect(r.state.turn).toMatchObject({ seat: 0, phase: 'ROLL', chain: 0 });
  });
  it('đá liên tiếp mọi quân đối thủ trên đường tới mục tiêu, bỏ qua quân có khiên', () => {
    const s = setup('c08', { 0: 10, 4: sameTile(1, 13), 5: sameTile(1, 14), 8: sameTile(2, 13) });
    s.effects.push({ kind: 'shield', pieceId: 8, turns: 1 });
    const r = use(give(s, 0, 6), 0, 5);
    expect(r.events.filter((e) => e.type === 'captured').map((e) => (e as { pieceId: number }).pieceId)).toEqual([4, 5]);
    expect(r.state.pieces[0].prog).toBe(16); // đá xong còn 2 điểm
    expect(r.state.pieces[8].prog).toBe(s.pieces[8].prog);
  });
  it('đi tiếp phần còn lại cũng đá quân đối thủ gặp trên đường và dừng đúng ô có quân', () => {
    const s = setup('c08', { 0: 20, 4: sameTile(1, 22), 5: sameTile(1, 24), 6: sameTile(1, 26) });
    const r = use(give(s, 0, 6), 0, 4); // cách 2, còn 4: qua ô 23, đá ô 24 và 26
    expect(r.events.filter((e) => e.type === 'captured').map((e) => (e as { pieceId: number }).pieceId)).toEqual([4, 5, 6]);
    expect(r.state.pieces[0].prog).toBe(26);
  });
  it('mục tiêu cách đúng tổng hai viên (2 xúc xắc) thì không còn điểm đi tiếp', () => {
    const s = setup('c08', { 0: 11, 4: sameTile(1, 18) });
    s.config = { ...s.config, dice: 2 };
    const roll = { dice: [3, 4], natural: [3, 4] };
    s.turn = { ...give(s, 0, 3).turn, ...roll, moves: movesFor(s, 0, roll) };
    const r = use(s, 0, 4);
    expect(r.state.pieces[0].prog).toBe(18);
  });
  it('2 xúc xắc: còn lại = viên lớn − khoảng cách', () => {
    const s = setup('c08', { 0: 11, 4: sameTile(1, 13) });
    s.config = { ...s.config, dice: 2 };
    const roll = { dice: [3, 4], natural: [3, 4] };
    s.turn = { ...give(s, 0, 3).turn, ...roll, moves: movesFor(s, 0, roll) };
    expect(use(s, 0, 4).state.pieces[0].prog).toBe(15); // cách 2, còn 4 − 2 = 2
  });
  it('lao mà không đá được ai (Thủy Ảnh) thì dừng tại chỗ, không đi tiếp', () => {
    const s = setup('c08', { 0: 10, 4: sameTile(1, 12) }, 'c07');
    s.effects.push({ kind: 'water_phantom', pieceId: 4, turns: 1, amount: 6 });
    expect(use(give(s, 0, 6), 0, 4).state.pieces[0].prog).toBe(12);
  });
  it('đi tiếp bị chướng ngại chặn thì dừng ở ô xa nhất đi được', () => {
    const s = setup('c08', { 0: 20, 4: sameTile(1, 22) });
    s.barriers = [{ tile: (SP[0] + 24) % L, owner: 1, expires: s.round + 3 }];
    expect(use(give(s, 0, 6), 0, 4).state.pieces[0].prog).toBe(23); // còn 4 điểm nhưng ô 24 bị chặn
  });
  it('năng lượng thưởng tăng theo số quân đá liên tiếp trong lượt, từ quân thứ 3 giữ nguyên', () => {
    const s = give(setup('c08', { 0: 10, 4: sameTile(1, 11), 5: sameTile(1, 13), 6: sameTile(1, 14), 7: sameTile(1, 15) }), 0, 6);
    s.energy[0] = 70; // đủ trả chi phí kỹ năng, còn chỗ dưới trần cho năng lượng thưởng
    s.pieces[1].prog = 60; // ghế đá đang dẫn đầu nên không có thưởng đá người dẫn đầu
    const r = use(s, 0, 7);
    const gains = r.events.flatMap((e) => (e.type === 'energy' && e.reason === 'capture' ? [e.amount] : []));
    const g = ENERGY.gain.capture;
    expect(gains).toEqual([g[0], g[1], g[2], g[2]]); // quân thứ 4 giữ mức cuối; trần nâng lên theo cấp nên nhận đủ
    expect(r.events.flatMap((e) => (e.type === 'captured' ? [e.streak] : []))).toEqual([1, 2, 3, 4]);
  });
  it('2 xúc xắc: tầm là viên lớn (hoặc đúng tổng hai viên), đá mọi quân trên đường tới đích', () => {
    const two = (target: number) => {
      const s = setup('c08', { 0: 11, 4: sameTile(1, 14), 5: sameTile(1, 15), 6: sameTile(1, 18) });
      s.config = { ...s.config, dice: 2 };
      const roll = { dice: [3, 4], natural: [3, 4] };
      s.turn = { ...give(s, 0, 3).turn, ...roll, moves: movesFor(s, 0, roll) };
      return use(s, 0, target).events.filter((e) => e.type === 'captured').map((e) => (e as { pieceId: number }).pieceId);
    };
    expect(two(6)).toEqual([4, 5, 6]); // đúng 3 + 4 ô
    expect(two(5)).toEqual([4, 5]); // trong viên lớn (4 ô): vẫn đá cả đường
    // xa hơn viên lớn mà không đúng tổng (5 ô) thì không nhắm được
    const s = setup('c08', { 0: 11, 4: sameTile(1, 16) });
    s.config = { ...s.config, dice: 2 };
    const roll = { dice: [3, 4], natural: [3, 4] };
    s.turn = { ...give(s, 0, 3).turn, ...roll, moves: movesFor(s, 0, roll) };
    expect(skillOption(s)).toBeNull();
  });
  it('không nhắm quân ngoài tầm, có khiên, hoặc nằm sau', () => {
    expect(skillOption(give(setup('c08', { 0: 10, 4: sameTile(1, 17) }), 0, 6))).toBeNull();
    const shield = setup('c08', { 0: 10, 4: sameTile(1, 14) });
    shield.effects.push({ kind: 'shield', pieceId: 4, turns: 1 });
    expect(skillOption(give(shield, 0, 6))).toBeNull();
    expect(skillOption(give(setup('c08', { 0: 10, 4: sameTile(1, 8) }), 0, 6))).toBeNull();
  });
  it('Thủy Ảnh trên mục tiêu: dịch chuyển phòng thủ thay vì bị đá', () => {
    const s = setup('c08', { 0: 10, 4: sameTile(1, 14) }, 'c07');
    s.effects.push({ kind: 'water_phantom', pieceId: 4, turns: 1, amount: 6 });
    const r = use(give(s, 0, 6), 0, 4);
    expect(types(r.events)).toContain('phantom_relocated');
    expect(types(r.events)).not.toContain('captured');
  });
});
