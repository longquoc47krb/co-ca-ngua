// Character Rework V3: tám kỹ năng mới (Phong Hành, Phản Chấn, Song Mệnh, Lôi Điện Liên Hoàn, Vùng Cấm, Hàn Ấn, Thủy Ảnh, Hỏa Long Xung Kích).
import { describe, expect, it } from 'vitest';
import { CHARACTERS, SKILLS } from '@ccn/content';
import { apply, createMatch, legalActions, movesFor, RULE_PRESETS, skillOption, targetProg, type GameEvent, type MatchState, type Seat } from '../src';

const L = 48;
const SP = [7, 19, 31, 43];
/** prog của ghế `seat` khi đứng trên cùng ô vòng với quân ghế 0 ở prog `q`. */
const sameTile = (seat: Seat, q: number) => (((SP[0] + q - SP[seat]) % L) + L) % L;

function setup(c0: string, progs: Record<number, number>, c1 = 'c01'): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: c0, 1: c1 } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.turn = { ...s.turn, seat: 0 };
  return s;
}
/** Đặt ghế `seat` vào pha đi quân với xúc xắc đã biết. */
function give(s: MatchState, seat: Seat, d: number): MatchState {
  const roll = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, chain: 0, priorChain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))], skillUsed: false, itemUsed: false, used: [], main: true, adjusted: false, reverse: false };
  return s;
}
const types = (events: GameEvent[]) => events.map((e) => e.type);
const use = (s: MatchState, target?: number, target2?: number) => apply(s, { type: 'use_skill', target, target2 });

describe('V3: bảng thông số', () => {
  it('hồi chiêu, giờ dùng và chi phí đúng cấu hình', () => {
    const cd: Record<string, number> = { c01: 6, c02: 4, c03: 6, c04: 6, c05: 4, c06: 3, c07: 7, c08: 6 };
    for (const [id, n] of Object.entries(cd)) {
      const skill = SKILLS[CHARACTERS[id].skill];
      expect(skill.activation.cooldownTurns, id).toBe(n);
      expect(skill.activation.energyCost, id).toBe(0);
      expect(skill.activation.mainTurnOnly, id).toBe(true);
    }
  });
  it('Thạch, Mộc, Băng: hiệu ứng dài thêm 1 vòng', () => {
    expect(SKILLS['skill.stone_retribution'].effects[0]).toMatchObject({ op: 'shield', turns: 2, counter: 2 });
    expect(SKILLS['skill.root_zone'].effects[0]).toMatchObject({ op: 'root_zone', turns: 3, size: 3, back: 3 });
    expect(SKILLS['skill.frost_mark'].effects[0]).toMatchObject({ op: 'status', status: 'frost_mark', turns: 2, amount: 2 });
  });
  it('kỹ năng không dùng được trong lượt thưởng', () => {
    const s = give(setup('c08', { 0: 10 }), 0, 6);
    s.turn.main = false;
    expect(skillOption(s)).toBeNull();
  });
});

describe('V3: Phong — Phong Hành', () => {
  it('đi thường rồi tiến thêm 1–2 ô, đoạn thêm không kích hoạt gì', () => {
    const s = give(setup('c01', { 0: 10 }), 0, 3);
    const opt = skillOption(s)!;
    expect(opt.targets2![0]).toEqual([1, 2]);
    const used = use(s, 0, 2).state;
    expect(used.cooldowns[0]).toBe(6);
    const r = apply(used, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[0].prog).toBe(15);
    expect(r.events.filter((e) => e.type === 'moved').map((e) => (e as { kind?: string }).kind)).toEqual([undefined, 'stride']);
  });
  it('chỉ còn nước đi của quân đã chọn', () => {
    const s = give(setup('c01', { 0: 10, 1: 12 }), 0, 3);
    const used = use(s, 0, 1).state;
    expect(used.turn.moves.every((m) => m.pieceId === 0)).toBe(true);
  });
  it('không dùng được nếu nước đi thường đá quân hoặc đoạn thêm bị chiếm', () => {
    const cap = give(setup('c01', { 0: 10, 4: sameTile(1, 13) }), 0, 3); // nước thường đá quân
    expect(skillOption(cap)).toBeNull();
    const blocked = give(setup('c01', { 0: 10, 4: sameTile(1, 14), 5: sameTile(1, 15) }), 0, 3); // cả hai ô đích thêm đều bị chiếm
    expect(skillOption(blocked)).toBeNull();
  });
  it('không dùng để xuất quân', () => {
    const s = give(setup('c01', {}), 0, 6);
    expect(skillOption(s)).toBeNull();
  });
});

describe('V3: Thạch — Phản Chấn', () => {
  it('đá quân được bảo vệ: khiên vỡ, quân tấn công bật lùi 2 ô, quân Thạch đứng yên', () => {
    let s = setup('c02', { 0: 10, 4: sameTile(1, 7) });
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
    let s = setup('c02', { 0: 10, 4: sameTile(1, 7), 5: sameTile(1, 6) });
    s = use(s, 0).state;
    give(s, 1, 3);
    s = apply(s, { type: 'move', pieceId: 4 }).state;
    give(s, 1, 4);
    const r = apply(s, { type: 'move', pieceId: 5 });
    expect(types(r.events)).toContain('captured');
  });
});

describe('V3: Vân — Song Mệnh', () => {
  it('tung hai kết quả độc lập, chỉ kết quả được chọn có hiệu lực', () => {
    const s = setup('c03', { 0: 10 });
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
    const s = setup('c03', { 0: 10 });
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
  it('mục tiêu đầu lùi 3, sét lan sang hai quân gần nhất, mỗi quân lùi 2', () => {
    const s = chain();
    const before = [4, 5, 6].map((i) => s.pieces[i].prog);
    const r = use(s, 0, 4);
    expect(r.events.find((e) => e.type === 'lightning_chain')).toMatchObject({ source: 0, targets: [4, 5, 6] });
    expect([4, 5, 6].map((i) => before[i - 4] - r.state.pieces[i].prog)).toEqual([3, 2, 2]);
    expect(types(r.events)).not.toContain('captured');
  });
  it('khiên ngắt chuỗi: các quân trước vẫn chịu, quân có khiên và các quân sau thì không', () => {
    const s = chain((x) => x.effects.push({ kind: 'shield', pieceId: 5, turns: 1 }));
    const before = [4, 5, 6].map((i) => s.pieces[i].prog);
    const r = use(s, 0, 4);
    expect([4, 5, 6].map((i) => before[i - 4] - r.state.pieces[i].prog)).toEqual([3, 0, 0]);
    expect(r.state.effects.some((e) => e.kind === 'shield')).toBe(false);
  });
  it('chỉ nhắm quân trong tầm 6 ô', () => {
    const s = setup('c04', { 0: 30, 4: sameTile(1, 37) });
    expect(skillOption(s)).toBeNull();
    const near = setup('c04', { 0: 30, 4: sameTile(1, 36) });
    expect(skillOption(near)!.targets2![0]).toEqual([4]);
  });
});

describe('V3: Mộc — Vùng Cấm', () => {
  const zone = () => use(setup('c05', { 0: 20 }), 0, 5).state; // lệch +1 (mã 1 + tầm 4): ô 28–30 (prog ghế 0: 21–23)
  it('tạo vùng 3 ô công khai, tồn tại 3 vòng', () => {
    const s = zone();
    expect(s.zones).toHaveLength(1);
    expect(s.zones[0]).toMatchObject({ owner: 0, back: 3, turns: 3 });
    expect(s.zones[0].tiles).toHaveLength(3);
    expect(s.cooldowns[0]).toBe(4);
  });
  it('quân đối thủ dừng trong vùng bị kéo lùi 3 ô, vùng biến mất', () => {
    const s = zone();
    s.pieces[4].prog = sameTile(1, 18);
    give(s, 1, 4); // dừng ở prog ghế 0 = 22 (trong vùng)
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(types(r.events)).toContain('zone_triggered');
    expect(r.state.pieces[4].prog).toBe(sameTile(1, 18) + 4 - 3);
    expect(r.state.zones).toHaveLength(0);
  });
  it('đi ngang qua không kích hoạt', () => {
    const s = zone();
    s.pieces[4].prog = sameTile(1, 18);
    give(s, 1, 6); // tới prog ghế 0 = 24, vượt vùng
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(types(r.events)).not.toContain('zone_triggered');
    expect(r.state.zones).toHaveLength(1);
  });
  it('hết hạn sau số lần tới lượt chủ vùng', () => {
    const s = zone();
    s.zones[0].turns = 1;
    s.turn = { ...s.turn, seat: 1, phase: 'MOVE', dice: [1], natural: [1], moves: [], legal: [] };
    const r = apply(s, { type: 'pass' });
    expect(types(r.events)).toContain('zone_expired');
    expect(r.state.zones).toHaveLength(0);
  });
  it('khiên chặn kéo lùi nhưng vùng vẫn mất', () => {
    const s = zone();
    s.pieces[4].prog = sameTile(1, 18);
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 1 });
    give(s, 1, 4);
    const r = apply(s, { type: 'move', pieceId: 4 });
    // khiên thường chỉ chặn đá quân, không chặn bước đi; vùng bị khiên đỡ
    expect(r.state.pieces[4].prog).toBe(sameTile(1, 22));
    expect(r.state.zones).toHaveLength(0);
  });
});

describe('V3: Băng — Hàn Ấn', () => {
  it('nước đi đầu tiên của quân bị đánh dấu giảm 2 ô, tối thiểu 1, rồi hết dấu', () => {
    let s = use(setup('c06', { 0: 10, 4: 30 }), 4).state;
    expect(s.effects.find((e) => e.kind === 'frost_mark')).toMatchObject({ pieceId: 4, turns: 2, amount: 2 });
    give(s, 1, 4);
    expect(targetProg(s, s.pieces[4])).toBe(32);
    give(s, 1, 1);
    expect(targetProg(s, s.pieces[4])).toBe(31);
    give(s, 1, 4);
    s = apply(s, { type: 'move', pieceId: 4 }).state;
    expect(s.effects.some((e) => e.kind === 'frost_mark')).toBe(false);
    give(s, 1, 4);
    expect(targetProg(s, s.pieces[4])).toBe(36);
  });
  it('khiên chặn Hàn Ấn và mất', () => {
    const s = setup('c06', { 0: 10, 4: 30 });
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 1 });
    const r = use(s, 4);
    expect(types(r.events)).toContain('status_blocked');
    expect(r.state.effects.some((e) => e.kind === 'frost_mark')).toBe(false);
    expect(r.state.effects.some((e) => e.kind === 'shield')).toBe(false);
  });
  it('hết hạn nếu quân không di chuyển trong lượt chính kế tiếp', () => {
    const s = use(setup('c06', { 0: 10, 4: 30 }), 4).state;
    s.effects.find((e) => e.kind === 'frost_mark')!.turns = 1;
    s.turn = { ...s.turn, seat: 1, phase: 'MOVE', dice: [1], natural: [1], moves: [], legal: [] };
    const r = apply(s, { type: 'pass' });
    expect(r.state.effects.some((e) => e.kind === 'frost_mark')).toBe(false);
  });
});

describe('V3: Thủy — Thủy Ảnh', () => {
  it('bị đá thì dịch chuyển lùi tối đa 6 ô thay vì về chuồng; kẻ tấn công chiếm ô cũ', () => {
    let s = use(setup('c07', { 0: 20, 4: sameTile(1, 17) }), 0).state;
    expect(s.effects.find((e) => e.kind === 'water_phantom')).toMatchObject({ pieceId: 0, amount: 6 });
    give(s, 1, 3);
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(types(r.events)).toContain('phantom_relocated');
    expect(types(r.events)).not.toContain('captured');
    expect(r.state.pieces[0].prog).toBe(14);
    expect(r.state.pieces[4].prog).toBe(sameTile(1, 20));
    expect(r.state.effects.some((e) => e.kind === 'water_phantom')).toBe(false);
    s = r.state;
    expect(s.stats[1].captures).toBe(0);
  });
  it('không có ô lùi hợp lệ thì bị đá bình thường', () => {
    const s = use(setup('c07', { 0: 3, 4: sameTile(1, 0) }), 0).state;
    // quân ở prog 3: lùi 6 → âm, lùi 3 → 0 vẫn được; chặn mọi ô 0–2 bằng quân khác
    s.pieces[1].prog = 0; s.pieces[2].prog = 1; s.pieces[3].prog = 2;
    s.config = { ...s.config, pairs: false };
    s.pieces[4].prog = sameTile(1, 0);
    give(s, 1, 3);
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(types(r.events)).toContain('captured');
  });
  it('không cộng dồn với khiên', () => {
    const s = setup('c07', { 0: 20 });
    s.effects.push({ kind: 'shield', pieceId: 0, turns: 1 });
    expect(skillOption(s)).toBeNull();
  });
});

describe('V3: Hỏa — Hỏa Long Xung Kích', () => {
  it('lao tới đá quân đối thủ trong tầm điểm xúc xắc, bỏ phần di chuyển còn lại', () => {
    const s = give(setup('c08', { 0: 10, 4: sameTile(1, 14) }), 0, 6);
    const r = use(s, 0, 4);
    expect(r.events.find((e) => e.type === 'moved')).toMatchObject({ kind: 'dash', from: 10, to: 14 });
    expect(types(r.events)).toContain('captured');
    expect(r.state.pieces[0].prog).toBe(14);
    expect(r.state.pieces[4].prog).toBe(-1);
    expect(r.state.cooldowns[0]).toBe(6);
    expect(r.state.turn.seat === 1 || r.state.turn.phase === 'ROLL').toBe(true); // lượt kết thúc hoặc tung thưởng theo luật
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
