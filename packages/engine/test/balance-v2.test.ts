import { describe, expect, it } from 'vitest';
import { LEGACY_SKILL, legacyOverrides } from './legacy';
import { BALANCE, CHARACTERS, ITEMS, SKILLS } from '@ccn/content';
import { apply, createMatch, movesFor, RULE_PRESETS, skillOption, type MatchState, type Seat } from '../src';

function setRoll(s: MatchState, seat: Seat, d: number) {
  const roll = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
}
/** Ghế 0 (nhân vật `c`) đi trước; ghế 1 mang Phong. Hồi chiêu ban đầu bị bỏ để thử từng kỹ năng. */
function setup(c: string, progs: Record<number, number>, dice?: number): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: c, 1: 'c01' }, skillOverrides: legacyOverrides({ 0: c, 1: 'c01' }) });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.turn.seat = 0;
  if (dice !== undefined) setRoll(s, 0, dice);
  return s;
}

describe('V2: bảng thông số', () => {
  it('kỹ năng V2 cũ (qua skillOverrides) đúng bảng, không phí năng lượng', () => {
    const cd: Record<string, number> = { c01: 5, c02: 4, c03: 4, c04: 5, c05: 3, c06: 5, c07: 4, c08: 4 };
    for (const [id, n] of Object.entries(cd)) {
      expect(SKILLS[LEGACY_SKILL[id]].activation.cooldownTurns, id).toBe(n);
      expect(SKILLS[LEGACY_SKILL[id]].activation.energyCost, id).toBe(0);
    }
  });
});

describe('V2: hồi chiêu', () => {
  it('mọi ghế bắt đầu với hồi chiêu 2 lượt chính, dùng được từ lượt thứ ba của mình', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: 'c02', 1: 'c02' }, skillOverrides: legacyOverrides({ 0: 'c02', 1: 'c02' }) });
    const first = s.turn.seat;
    expect(s.cooldowns[first]).toBe(BALANCE.skills.initialCooldown - 1);
    expect(s.cooldowns[first === 0 ? 1 : 0]).toBe(BALANCE.skills.initialCooldown);
  });
  it('lượt tung thưởng không làm giảm hồi chiêu', () => {
    let s = setup('c02', { 0: 10 }, 6);
    s.turn.chain = 1; // mặt 6: được tung thêm
    s.cooldowns[0] = 3;
    s = apply(s, { type: 'move', pieceId: 0 }).state; // 6: được tung thêm
    expect(s.turn.seat).toBe(0);
    expect(s.cooldowns[0]).toBe(3);
  });
  it('chưa dùng thì không tốn hồi chiêu', () => {
    const s = setup('c02', { 0: 10 });
    expect(s.cooldowns[0]).toBe(0);
    expect(skillOption(s)).not.toBeNull();
  });
});

describe('V2: Thạch — Khiên Đá', () => {
  it('không cộng dồn: quân đã có khiên không chọn lại được', () => {
    const s = setup('c02', { 0: 10, 1: 20 });
    const after = apply(s, { type: 'use_skill', target: 0 }).state;
    expect(skillOption(after)).toBeNull();
  });
  it('khiên đỡ bẫy rồi mất', () => {
    let s = setup('c02', { 0: 10 });
    s = apply(s, { type: 'use_skill', target: 0 }).state;
    // ghế 1 đặt bẫy ngay ô quân 0 sẽ đứng, rồi quân 0 bước vào
    s.traps = [{ tile: (s.pieces[0].prog + 7 + 3) % 48, owner: 1, back: 4, expires: 99 }];
    s.turn.seat = 0; setRoll(s, 0, 3);
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.pieces[0].prog).toBe(13);
    expect(r.events.map((e) => e.type)).toContain('shield_ended');
    expect(r.state.traps).toHaveLength(0);
  });
});

describe('V2: Vân — Tung Lại', () => {
  it('không dùng được trong lượt tung thưởng', () => {
    let s = setup('c03', { 0: 10 }, 6);
    s.turn.chain = 1;
    expect(skillOption(s)).not.toBeNull();
    s = apply(s, { type: 'move', pieceId: 0 }).state; // 6: tung thêm
    expect(s.turn.seat).toBe(0);
    expect(s.turn.main).toBe(false);
    expect(skillOption(s)).toBeNull();
  });
  it('vật phẩm tung lại không dùng chung lượt với kỹ năng', () => {
    const s = setup('c03', { 0: 10 }, 3);
    s.itemsOn = true; s.inventory[0] = ['item.phu_gieo_lai'];
    const r = apply(s, { type: 'use_skill' }).state;
    expect(r.turn.used).toContain('reroll');
    expect(skillOption(r)).toBeNull();
  });
});

describe('V2: Lôi — Đẩy Lùi', () => {
  it('chỉ nhắm quân trong tầm 8 ô', () => {
    const s = setup('c04', { 0: 20, 4: 10 }); // quân 4 ở ô 29, cách ô 27 hai ô
    expect(skillOption(s)!.targets).toEqual([4]);
    const far = setup('c04', { 0: 20, 4: 40 });
    expect(skillOption(far)).toBeNull();
  });
  it('quân bị đẩy không đá quân và không nhặt vật phẩm', () => {
    const s = setup('c04', { 0: 20, 4: 10 });
    const r = apply(s, { type: 'use_skill', target: 4 });
    expect(r.events.map((e) => e.type)).not.toContain('captured');
    expect(r.state.pieces[4].prog).toBe(6);
  });
});

describe('V2: Mộc — Bẫy Rễ', () => {
  it('đặt tại ô quân hoặc 1–3 ô phía sau, tối đa một bẫy', () => {
    const s = setup('c05', { 0: 10 });
    expect(skillOption(s)!.targets2).toEqual({ 0: [0, 1, 2, 3] });
    const r = apply(s, { type: 'use_skill', target: 0, target2: 2 });
    expect(r.state.traps).toEqual([{ tile: (7 + 8) % 48, owner: 0, back: 4, onPass: true, expires: 5 }]);
    // đã có một bẫy thì không đặt tiếp
    const again = { ...r.state, cooldowns: { ...r.state.cooldowns, 0: 0 }, turn: { ...r.state.turn, skillUsed: false } };
    expect(skillOption(again)).toBeNull();
  });
  it('không đặt tại ô xuất quân', () => {
    const s = setup('c05', { 0: 2 });
    expect(skillOption(s)!.targets2).toEqual({ 0: [0, 1] }); // ô thứ ba lùi là ô xuất quân
  });
  it('bẫy hết hạn sau 5 vòng', () => {
    let s = setup('c05', { 0: 10 });
    s = apply(s, { type: 'use_skill', target: 0, target2: 0 }).state;
    expect(s.traps[0].expires).toBe(s.round + 4);
    s.round = s.traps[0].expires; // vòng cuối còn hiệu lực
    s.turn.seat = 1; setRoll(s, 1, 3); // ghế 1 không có quân ra: bỏ lượt, sang vòng mới
    const r = apply(s, { type: 'pass' });
    expect(r.state.round).toBe(s.round + 1);
    expect(r.state.traps).toHaveLength(0);
    expect(r.events.map((e) => e.type)).toContain('trap_expired');
  });
  it('đối thủ dừng đúng ô bẫy bị lùi 4 ô', () => {
    let s = setup('c05', { 0: 10, 4: 20 });
    s = apply(s, { type: 'use_skill', target: 0, target2: 0 }).state;
    const trapTile = s.traps[0].tile;
    const from = (trapTile - 19 + 48) % 48 - 2; // quân 4 cách bẫy 2 ô phía sau
    s.pieces[4].prog = from;
    s.turn.seat = 1; setRoll(s, 1, 2);
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(r.events.map((e) => e.type)).toContain('trap_triggered');
    expect(r.state.pieces[4].prog).toBe(from + 2 - 4);
  });
});

describe('V2: Băng — Đóng Băng', () => {
  it('không chọn lại cùng một quân hai lần liên tiếp', () => {
    let s = setup('c06', { 0: 5, 4: 12, 5: 14 });
    s = apply(s, { type: 'use_skill', target: 4 }).state;
    s.cooldowns[0] = 0; s.turnCount += 20; s.turn = { ...s.turn, skillUsed: false, used: [], phase: 'ROLL' };
    expect(skillOption(s)!.targets).toEqual([5]);
  });
  it('hết đóng băng thì miễn nhiễm một lượt chính', () => {
    let s = setup('c06', { 0: 5, 4: 12, 5: 14 });
    s = apply(s, { type: 'use_skill', target: 4 }).state;
    s.turn.seat = 1; setRoll(s, 1, 3); // ghế 1: quân 4 đang ngủ, quân 5 đi được
    s = apply(s, { type: 'move', pieceId: 5 }).state;
    expect(s.effects.some((e) => e.kind === 'sleep')).toBe(false);
    expect(s.effects.some((e) => e.kind === 'cc_immunity' && e.pieceId === 4)).toBe(true);
  });
});

describe('V2: Thủy — Đi Ngược', () => {
  it('đá lùi được quân phía sau và được tung thêm; không dùng ở lượt thưởng', () => {
    let s = setup('c07', { 0: 20, 4: 0 }, 3); // quân 4 của ghế 1 ở ô 19, quân 0 ở ô 27: lùi 3 không tới; dùng quân khác
    s.pieces[4].prog = 30; // ô 49 % 48 = 1 → không liên quan
    s = setup('c07', { 0: 22, 4: 10 }, 3); // quân 0 ô 29 lùi 3 → ô 26; quân 4 ô 29 → đặt ô 26 = prog 7
    s.pieces[4].prog = 7; // ô 26
    const opt = skillOption(s)!;
    expect(opt).not.toBeNull();
    s = apply(s, { type: 'use_skill' }).state;
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.events.map((e) => e.type)).toContain('captured');
    expect(r.state.turn).toMatchObject({ seat: 0 });
    expect(r.state.turn.main).toBe(false);
    expect(skillOption(r.state)).toBeNull();
  });
});

describe('V2: Hỏa — Đổi Chỗ', () => {
  it('chỉ đổi với quân phía trước trong tầm 6 ô, không kích hoạt đá quân', () => {
    const near = setup('c08', { 0: 5, 4: 44 }); // quân 4 cách 3 ô phía trước
    expect(skillOption(near)!.targets2).toEqual({ 0: [4] });
    const far = setup('c08', { 0: 5, 4: 2 }); // cách 9 ô
    expect(skillOption(far)).toBeNull();
    const r = apply(near, { type: 'use_skill', target: 0, target2: 4 });
    expect(r.events.map((e) => e.type)).not.toContain('captured');
  });
});

describe('V2: không cộng dồn kỹ năng và vật phẩm cùng loại', () => {
  it('vật phẩm không bị khoá nhóm: khiên vật phẩm dùng được sau khiên kỹ năng', () => {
    let s = setup('c02', { 0: 10, 1: 20 });
    s.itemsOn = true; s.inventory[0] = ['item.phu_khien_men'];
    s = apply(s, { type: 'use_skill', target: 0 }).state;
    expect(s.turn.used).toContain('shield');
    s.energy[0] = 100;
    expect(() => apply(s, { type: 'use_item', slot: 0, target: 1 })).not.toThrow();
  });
});

describe('Bùa theo V2', () => {
  it('Bùa Rễ Cuốn tự tan sau 4 vòng và Bùa Hất Lùi có tầm như kỹ năng gốc', () => {
    const trap = ITEMS['item.phu_re_cuon'].effects[0] as any;
    const push = ITEMS['item.phu_hat_lui'].effects[0] as any;
    expect(trap.lifetimeRounds).toBe(4);
    expect(push.range).toBe((SKILLS['skill.hat_lui'].effects[0] as any).range);
  });
});

describe('V3: Lôi Kích (thử nghiệm) và Hỏa tầm 8', () => {
  it('Lôi Kích: tầm 8, hất lùi 3, hồi chiêu 4; chỉ bật qua skillOverrides', () => {
    const k = SKILLS['skill.loi_kich'];
    expect(k.activation.cooldownTurns).toBe(4);
    expect(k.effects[0]).toMatchObject({ op: 'move_by', steps: -3, range: 8 });
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: 'c04', 1: 'c01' }, skillOverrides: { 0: 'skill.loi_kich' } });
    expect(s.skillOverrides?.[0]).toBe('skill.loi_kich');
    expect(createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, characters: { 0: 'c04', 1: 'c01' } }).skillOverrides).toEqual({});
  });
  it('Hỏa hoán vị tầm 8', () => {
    expect((SKILLS['skill.ao_lua'].effects[0] as any).range).toBe(8);
  });
});
