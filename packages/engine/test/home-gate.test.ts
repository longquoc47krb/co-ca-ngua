import { describe, expect, it } from 'vitest';
import {
  apply, createMatch, getMap, makeRng, chooseAction, movesFor, redactFor, replay, targetFor, viewFor, ENGINE_VERSION, RULE_PRESETS,
  type Action, type GameEvent, type MatchState, type Seat,
} from '../src';

const map = getMap('san-dinh');
const L = map.loopLength;
const GATE = L - 1;
const fresh = (preset: 'chuan-viet' | 'nhanh' = 'nhanh', seats: Seat[] = [0, 1]): MatchState => {
  const s = createMatch({ seats, config: RULE_PRESETS[preset], seed: 1 });
  for (const p of s.pieces) p.prog = -1;
  s.turn.seat = 0;
  return s;
};
const roll = (s: MatchState, seat: Seat, ...dice: number[]): MatchState => {
  s.turn = { ...s.turn, seat, phase: 'MOVE', dice, natural: dice, chain: 0 };
  const moves = movesFor(s, seat, { dice, natural: dice });
  s.turn.moves = moves;
  s.turn.legal = [...new Set(moves.map((m) => m.pieceId))];
  return s;
};
const move = (s: MatchState, pieceId: number, die?: number) => apply(s, { type: 'move', pieceId, die });
const opened = (events: GameEvent[]) => events.filter((e) => e.type === 'home_gate_opened');
const to = (s: MatchState, id: number, d: number) => targetFor(s, s.pieces[id], { dice: [d], natural: [d] });
/** quân của `seat` đứng cùng ô vòng với ô trước cổng của ghế `owner` */
const onGateOf = (owner: Seat, seat: Seat) => (((map.players[owner].spawnIndex + GATE - map.players[seat].spawnIndex) % L) + L) % L;

describe('cổng chuồng', () => {
  it('đầu trận mọi cổng đều khóa; luật có bật cổng', () => {
    for (const preset of ['chuan-viet', 'nhanh'] as const) {
      expect(RULE_PRESETS[preset].homeGate).toBe(true);
      expect(createMatch({ seats: [0, 1], config: RULE_PRESETS[preset], seed: 1 }).gates).toBeUndefined();
    }
  });
  it('dừng đúng ô trước cổng thì mở, phát sự kiện một lần', () => {
    const s = fresh();
    s.pieces[0].prog = GATE - 3;
    s.pieces[1].prog = GATE - 2;
    const r = move(roll(s, 0, 3), 0);
    expect(opened(r.events)).toEqual([{ type: 'home_gate_opened', seat: 0, pieceId: 0, tile: map.players[0].spawnIndex === 0 ? GATE : (map.players[0].spawnIndex + GATE) % L, turn: 1 }]);
    expect(r.state.gates).toEqual({ 0: { pieceId: 0, turn: 1 } });
    // quân thứ hai dừng tại đó (ghép đôi) không mở lại
    expect(opened(move(roll(r.state, 0, 2), 1).events)).toEqual([]);
  });
  it('đang khóa thì không đi quá cổng, kể cả từ xa', () => {
    const s = fresh();
    s.pieces[0].prog = GATE - 2;
    expect(to(s, 0, 2)).toBe(GATE);
    for (const d of [3, 4, 5, 6]) expect(to(s, 0, d)).toBeNull();
    s.gates = { 0: { pieceId: 0, turn: 1 } };
    expect(to(s, 0, 3)).toBe(GATE + 1);
  });
  it('quân đối phương dừng ở ô trước cổng không mở', () => {
    const s = fresh();
    s.pieces[4].prog = onGateOf(0, 1) - 2;
    const r = move(roll(s, 1, 2), 4);
    expect(r.state.pieces[4].prog).toBe(onGateOf(0, 1));
    expect(r.state.gates).toBeUndefined();
  });
  it('bị bẫy đẩy khỏi ô trước cổng thì không mở (xét vị trí cuối)', () => {
    const s = fresh();
    s.pieces[0].prog = GATE - 3;
    s.traps.push({ tile: (map.players[0].spawnIndex + GATE) % L, owner: 1, back: 4, expires: 99 });
    const r = move(roll(s, 0, 3), 0);
    expect(r.state.pieces[0].prog).toBeLessThan(GATE);
    expect(r.state.gates).toBeUndefined();
  });
  it('quân mở cổng bị đá thì cổng vẫn mở', () => {
    const s = fresh();
    s.pieces[0].prog = GATE - 1;
    const a = move(roll(s, 0, 1), 0).state;
    a.pieces[4].prog = onGateOf(0, 1) - 2;
    const b = move(roll(a, 1, 2), 4);
    expect(b.state.pieces[0].prog).toBe(-1);
    expect(b.state.gates?.[0]).toBeDefined();
  });
  it('2 xúc xắc: viên đầu mở cổng thì viên còn lại đi vào chuồng được ngay', () => {
    const s = createMatch({ seats: [0, 1], config: { ...RULE_PRESETS.nhanh, dice: 2 }, seed: 1 });
    for (const p of s.pieces) p.prog = -1;
    s.pieces[0].prog = GATE - 2;
    const r = move(roll(s, 0, 2, 3), 0, 0);
    expect(r.state.turn.moves).toContainEqual({ pieceId: 0, die: undefined });
    expect(move(r.state, 0).state.pieces[0].prog).toBe(GATE + 3);
  });
  it('khiên phản chấn bật quân khỏi ô trước cổng thì không mở', () => {
    const s = fresh();
    s.pieces[0].prog = GATE - 3;
    s.pieces[4].prog = onGateOf(0, 1);
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 3, amount: 2 });
    const r = move(roll(s, 0, 3), 0);
    expect(r.events.map((e) => e.type)).toContain('counter_strike');
    expect(r.state.pieces[0].prog).toBeLessThan(GATE);
    expect(r.state.gates).toBeUndefined();
  });
  it('vật phẩm cộng bước đưa quân tới đúng ô trước cổng thì mở; không vượt được cổng khóa', () => {
    const s = fresh();
    s.itemsOn = true;
    s.pieces[0].prog = GATE - 5;
    s.inventory[0] = ['item.compass']; // +3
    s.energy[0] = 100;
    const used = apply(roll(s, 0, 2), { type: 'use_item', slot: 0 }).state;
    expect(used.turn.dice).toEqual([5]);
    expect(opened(move(used, 0).events)).toHaveLength(1);
    const near = fresh();
    near.pieces[0].prog = GATE - 1;
    near.inventory[0] = ['item.compass'];
    near.energy[0] = 100;
    // +3 chỉ làm quân vượt cổng: vật phẩm không còn nước đi nào nên không dùng được
    expect(() => apply(roll(near, 0, 1), { type: 'use_item', slot: 0 })).toThrow();
  });
  it('quân đã ở trong chuồng vẫn leo bậc dù cổng chưa ghi nhận (bàn thử nghiệm)', () => {
    const s = fresh();
    s.pieces[0].prog = GATE + 1;
    expect(to(s, 0, 2)).toBe(GATE + 3);
  });
  it('khiên phản chấn bật quân khỏi ô trước cổng thì không mở', () => {
    const s = fresh();
    s.pieces[0].prog = GATE - 3;
    s.pieces[4].prog = onGateOf(0, 1);
    s.effects.push({ kind: 'shield', pieceId: 4, turns: 3, amount: 2 });
    const r = move(roll(s, 0, 3), 0);
    expect(r.events.map((e) => e.type)).toContain('counter_strike');
    expect(r.state.pieces[0].prog).toBeLessThan(GATE);
    expect(r.state.gates).toBeUndefined();
  });
  it('vật phẩm cộng bước đưa quân tới đúng ô trước cổng thì mở; không vượt được cổng khóa', () => {
    const s = fresh();
    s.itemsOn = true;
    s.pieces[0].prog = GATE - 5;
    s.inventory[0] = ['item.compass']; // +3
    s.energy[0] = 100;
    const used = apply(roll(s, 0, 2), { type: 'use_item', slot: 0 }).state;
    expect(used.turn.dice).toEqual([5]);
    expect(opened(move(used, 0).events)).toHaveLength(1);
    const near = fresh();
    near.itemsOn = true;
    near.pieces[0].prog = GATE - 1;
    near.inventory[0] = ['item.compass'];
    near.energy[0] = 100;
    // +3 chỉ làm quân vượt cổng khóa: không còn nước đi nên vật phẩm không dùng được
    expect(() => apply(roll(near, 0, 1), { type: 'use_item', slot: 0 })).toThrow();
  });
  it('quân đã ở trong chuồng vẫn leo bậc dù cổng chưa ghi nhận (bàn thử nghiệm)', () => {
    const s = fresh();
    s.pieces[0].prog = GATE + 1;
    expect(to(s, 0, 2)).toBe(GATE + 3);
  });
  it('nhiều ghế mở cổng độc lập; bản chụp cho người chơi giữ trạng thái cổng', () => {
    const s = fresh('nhanh', [0, 1]);
    s.pieces[0].prog = GATE - 1;
    s.pieces[4].prog = GATE - 1;
    const a = move(roll(s, 0, 1), 0).state;
    const b = move(roll(a, 1, 1), 4).state;
    expect(Object.keys(b.gates!)).toEqual(['0', '1']);
    for (const view of [viewFor(b, 0), viewFor(b, 'spectator'), redactFor(b, 1)]) expect(view.gates).toEqual(b.gates);
    expect((JSON.parse(JSON.stringify(b)) as MatchState).gates).toEqual(b.gates);
  });
  it('luật không bật cổng thì đi thẳng vào chuồng như cũ (bản ghi cũ phát lại đúng)', () => {
    const s = fresh();
    s.config = { ...s.config, homeGate: undefined };
    s.pieces[0].prog = GATE - 2;
    expect(to(s, 0, 4)).toBe(GATE + 2);
  });
  it('bot chọn nước mở cổng', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const s = fresh();
      s.pieces[0].prog = GATE - 3;
      s.pieces[1].prog = 5;
      expect(chooseAction(roll(s, 0, 3), level, () => 0.99)).toMatchObject({ type: 'move', pieceId: 0 });
    }
  });
  it('trận bot chơi trọn vẹn: không quân nào vào chuồng trước khi cổng mở, và phát lại đúng', () => {
    for (let seed = 0; seed < 5; seed++) {
      const config = RULE_PRESETS.nhanh, seats: Seat[] = [0, 1, 2, 3];
      let s = createMatch({ seats, config, seed, items: true, characters: { 0: 'c01', 1: 'c02', 2: 'c03', 3: 'c04' } });
      const rng = makeRng(seed), actions: { action: Action }[] = [];
      for (let i = 0; i < 4000 && s.status === 'playing'; i++) {
        const action = chooseAction(s, 'medium', rng);
        const r = apply(s, action);
        actions.push({ action });
        for (const e of r.events) if (e.type === 'entered_home') expect(r.state.gates?.[r.state.pieces[e.pieceId].seat]).toBeDefined();
        s = r.state;
      }
      expect(s.status).toBe('finished');
      expect(replay({ engineVersion: ENGINE_VERSION, seed, config, seats, mapId: s.mapId, items: true, characters: s.characters, actions }).gates).toEqual(s.gates);
    }
  });
});
