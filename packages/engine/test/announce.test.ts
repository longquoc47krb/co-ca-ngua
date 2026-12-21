import { describe, expect, it } from 'vitest';
import { ANNOUNCE_IDS, ANNOUNCER, comboId } from '@ccn/content';
import { apply, createMatch, getMap, movesFor, RULE_PRESETS, type GameEvent, type MatchState, type Seat } from '../src';
import { announce } from '../src/announce';

const L = getMap('san-dinh').loopLength;
const setup = (progs: Record<number, number> = {}, c0 = 'c08'): MatchState => {
  const s = createMatch({ seats: [0, 1, 2], config: RULE_PRESETS['chuan-viet'], seed: 3, characters: { 0: c0, 1: 'c01', 2: 'c01' } });
  s.cooldowns = { 0: 0, 1: 0, 2: 0, 3: 0 };
  s.energy = { 0: 100, 1: 100, 2: 100, 3: 100 };
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.turn = { ...s.turn, seat: 0 };
  return s;
};
const captured = (seat: Seat, victimSeat: Seat, streak = 1, fromProg = 5): GameEvent =>
  ({ type: 'captured', seat, victimSeat, pieceId: victimSeat * 4, fromProg, streak });
/** chạy riêng bộ lời bình trên một dãy sự kiện cho sẵn */
const run = (s: MatchState, turnSeat: Seat, events: GameEvent[]) =>
  announce(s, turnSeat, events).flatMap((e) => (e.type === 'announce' ? [e] : []));
const ids = (s: MatchState, turnSeat: Seat, events: GameEvent[]) => run(s, turnSeat, events).flatMap((e) => e.ids);
const turnTo = (seat: Seat): GameEvent => ({ type: 'turn', seat, phase: 'ROLL', round: 1 });

describe('cấu hình lời bình', () => {
  it('đủ 15 event, mỗi event có đủ thông số trình diễn', () => {
    expect(Object.keys(ANNOUNCER.events).sort()).toEqual([...ANNOUNCE_IDS].sort());
    for (const id of ANNOUNCE_IDS) {
      const e = ANNOUNCER.events[id];
      expect(e.title, id).toBeTruthy();
      expect(e.color, id).toMatch(/^#[0-9A-F]{6}$/i);
      expect(e.durationMs, id).toBeGreaterThan(0);
    }
    expect(Math.max(...ANNOUNCE_IDS.map((id) => ANNOUNCER.events[id].priority))).toBe(ANNOUNCER.events.victory.priority);
  });
  it('tên combo từ 2 đến 8+, cấp cao ưu tiên hơn', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 12].map(comboId)).toEqual([null, 'double_kick', 'triple_kick', 'quadra_kick', 'penta_kick', 'hexa_kick', 'godlike', 'legendary', 'legendary']);
    const order = [2, 3, 4, 5, 6, 7, 8].map((n) => ANNOUNCER.events[comboId(n)!].priority);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});

describe('danh hiệu', () => {
  it('first kick chỉ một lần mỗi trận; combo theo streak của engine', () => {
    const s = setup();
    expect(ids(s, 0, [captured(0, 1)])).toEqual(['first_kick']);
    expect(ids(s, 0, [captured(0, 1, 2)])).toEqual(['double_kick']);
    expect(ids(s, 0, [captured(0, 1, 9)])).toEqual(['legendary']);
  });
  it('revenge: trong 2 lượt của mình, mỗi lần bị đá chỉ dùng một lần', () => {
    const s = setup();
    ids(s, 1, [captured(1, 0), turnTo(2), turnTo(0)]);
    expect(ids(s, 0, [captured(0, 1)])).toContain('revenge');
    expect(ids(s, 0, [captured(0, 1)])).not.toContain('revenge');
    // bị đá lại: còn hiệu lực ở lượt thứ hai, hết sau đó
    ids(s, 1, [captured(1, 0), turnTo(0), turnTo(1)]);
    const late = structuredClone(s);
    expect(ids(s, 0, [captured(0, 1)])).toContain('revenge');
    late.announce.grudges[0] = [{ by: 1, left: 2 }];
    ids(late, 0, [turnTo(1), turnTo(0), turnTo(1)]);
    expect(ids(late, 0, [captured(0, 1)])).not.toContain('revenge');
  });
  it('lượt tung thêm cùng ghế không tính là hết lượt', () => {
    const s = setup();
    s.announce.grudges[0] = [{ by: 1, left: 1 }];
    ids(s, 0, [turnTo(0)]);
    expect(ids(s, 0, [captured(0, 1)])).toContain('revenge');
  });
  it('shutdown: người đã đá 3 quân (qua nhiều lượt) bị đá; bộ đếm về 0', () => {
    const s = setup();
    for (let i = 0; i < 3; i++) ids(s, 1, [captured(1, 2), turnTo(2), turnTo(0)]);
    expect(ids(s, 0, [captured(0, 1)])).toContain('shutdown');
    expect(s.announce.spree[1]).toBe(0);
    expect(ids(s, 0, [captured(0, 1)])).not.toContain('shutdown');
  });
  it('wipeout: đầu lượt có ít nhất 2 quân trên đường và bị đá hết', () => {
    const s = setup();
    s.announce.track[1] = 2;
    expect(ids(s, 0, [captured(0, 1)])).toContain('wipeout');
    const one = setup();
    one.announce.track[1] = 1;
    expect(ids(one, 0, [captured(0, 1)])).not.toContain('wipeout');
    const left = setup({ 5: 8 }); // còn một quân trên đường
    left.announce.track[1] = 2;
    expect(ids(left, 0, [captured(0, 1)])).not.toContain('wipeout');
  });
  it('dream crusher: quân cách cửa chuồng tối đa 6 ô', () => {
    expect(ids(setup(), 0, [captured(0, 1, 1, L - 7)])).toContain('dream_crusher');
    expect(ids(setup(), 0, [captured(0, 1, 1, L - 8)])).not.toContain('dream_crusher');
  });
  it('first finish một lần; victory cho người đứng đầu', () => {
    const s = setup();
    const home: GameEvent = { type: 'entered_home', seat: 2, pieceId: 8, step: 1 };
    expect(ids(s, 2, [home])).toEqual(['first_finish']);
    expect(ids(s, 2, [home])).toEqual([]);
    expect(run(s, 2, [{ type: 'match_ended', reason: 'all-done', ranking: [2, 0, 1] }])).toMatchObject([{ seat: 2, ids: ['victory'] }]);
  });
  it('đẩy lùi, đổi chỗ, bẫy không phải là đá', () => {
    expect(ids(setup(), 0, [
      { type: 'pushed', seat: 1, pieceId: 4, from: 9, to: 6, path: [8, 7, 6] },
      { type: 'swapped', seat: 0, pieceId: 0, from: 1, to: 2, otherId: 4, otherFrom: 2, otherTo: 1 },
    ])).toEqual([]);
  });
});

describe('qua engine thật', () => {
  const at = (seat: Seat, prog: number) => {
    const map = getMap('san-dinh');
    const tile = (map.players[0].spawnIndex + prog) % L;
    return (tile - map.players[seat].spawnIndex + L) % L;
  };
  const dash = (s: MatchState, target: number) => {
    const roll = { dice: [6], natural: [6] };
    s.turn = { ...s.turn, phase: 'MOVE', ...roll, moves: movesFor(s, 0, roll) };
    return apply(s, { type: 'use_skill', target: 0, target2: target });
  };
  it('đá liên tiếp bằng kỹ năng: lời bình đứng ngay sau từng cú đá, seq duy nhất', () => {
    const s = setup({ 0: 10, 4: at(1, 13), 5: at(1, 15) });
    const r = dash(s, 5);
    const i = r.events.findIndex((e) => e.type === 'captured');
    expect(r.events[i + 1]).toMatchObject({ type: 'announce', ids: ['first_kick'] });
    expect(r.events.flatMap((e) => (e.type === 'announce' ? e.ids : []))).toEqual(['first_kick', 'double_kick']);
    expect(r.state.eventSeq).toBe(s.eventSeq + r.events.length);
  });
  it('khiên đỡ cú đá: not today, không tính đá', () => {
    const s = setup({ 0: 10, 4: at(1, 13), 5: at(1, 15) });
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 1 });
    const r = dash(s, 5);
    const all = r.events.flatMap((e) => (e.type === 'announce' ? e.ids : []));
    expect(all).toContain('not_today');
    expect(all).not.toContain('double_kick');
  });
  it('hành động không làm đổi trạng thái lời bình của trạng thái cũ', () => {
    const s = setup({ 0: 10, 4: at(1, 14) });
    dash(s, 4);
    expect(s.announce.firstKick).toBe(false);
    expect(s.announce.grudges[1]).toBeUndefined();
  });
});
