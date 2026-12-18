import { describe, expect, it } from 'vitest';
import {
  apply, chooseAction, contentHash, createMatch, ENGINE_VERSION, filterEvents, getMap, itemOptions, ITEM_RULES, ITEMS, zoneOf,
  legalActions, makeRng, movesFor, redactFor, replay, RULE_PRESETS, tileIndex, viewFor,
  type Action, type MatchState, type Seat,
} from '../src';

const MAP = getMap('san-dinh');

function setRoll(s: MatchState, seat: Seat, d: number) {
  const roll = { dice: [d], natural: [d] };
  const moves = movesFor(s, seat, roll);
  s.turn = { ...s.turn, seat, phase: 'MOVE', ...roll, chain: 0, moves, legal: [...new Set(moves.map((m) => m.pieceId))] };
}

/** Trận 2 người có vật phẩm, đặt sẵn quân, ghế 0 đang đi; bàn dọn sạch hộp. */
function setup(progs: Record<number, number>, dice?: number): MatchState {
  const s = createMatch({ seats: [0, 1], config: RULE_PRESETS['chuan-viet'], seed: 1, items: true });
  s.boxes = [];
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.turn.seat = 0;
  if (dice !== undefined) setRoll(s, 0, dice);
  return s;
}
/** quân 4 (ghế 1) đặt ở vị trí còn cách ô `prog` của ghế 0 đúng `gap` bước */
const behind = (prog: number, gap: number) =>
  (tileIndex(MAP, 0, prog) - gap - MAP.players[1].spawnIndex + MAP.loopLength) % MAP.loopLength;

describe('hộp vật phẩm', () => {
  it('mỗi đội có tối đa một hộp trong phần vòng của mình, suốt cả trận kể cả khi hộp sinh lại', () => {
    const maxPerZone = (boxes: number[]) => Math.max(0, ...[0, 1, 2, 3].map((z) => boxes.filter((t) => zoneOf(MAP, t) === z).length));
    let respawns = 0;
    for (let seed = 1; seed <= 30; seed++) {
      let s = createMatch({ seats: [0, 1, 2, 3], config: RULE_PRESETS.nhanh, seed, items: true });
      expect(maxPerZone(s.boxes), `seed ${seed} đầu trận`).toBeLessThanOrEqual(1);
      const rng = makeRng(seed);
      for (let i = 0; i < 600 && s.status === 'playing'; i++) {
        const r = apply(s, chooseAction(s, 'easy', rng));
        respawns += r.events.filter((e) => e.type === 'box_spawned').length;
        s = r.state;
        expect(maxPerZone(s.boxes), `seed ${seed} bước ${i}`).toBeLessThanOrEqual(1);
      }
    }
    expect(respawns).toBeGreaterThan(10); // có thật sự sinh lại hộp trong các ván mô phỏng
  });

  it('phần vòng của đội: chia theo ô xuất quân, vòng quay lại', () => {
    const start = (seat: 0 | 1 | 2 | 3) => MAP.players[seat].spawnIndex;
    for (const seat of [0, 1, 2, 3] as const) {
      expect(zoneOf(MAP, start(seat))).toBe(seat);
      expect(zoneOf(MAP, (start(seat) + 1) % MAP.loopLength)).toBe(seat);
    }
    const lowest = ([0, 1, 2, 3] as const).reduce((a, b) => (start(a) <= start(b) ? a : b));
    const highest = ([0, 1, 2, 3] as const).reduce((a, b) => (start(a) >= start(b) ? a : b));
    expect(zoneOf(MAP, 0)).toBe(start(lowest) === 0 ? lowest : highest);
  });

  it('đầu trận đặt đủ số hộp, không đặt ở ô xuất quân; trận không vật phẩm thì không có', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS.nhanh, seed: 7, items: true });
    expect(new Set(s.boxes).size).toBe(ITEM_RULES.boxes);
    for (const t of s.boxes) expect(MAP.tiles[t].type).not.toBe('spawn');
    expect(createMatch({ seats: [0, 1], config: RULE_PRESETS.nhanh, seed: 7 }).boxes).toEqual([]);
  });

  it('dừng đúng ô thì nhặt, hộp mới sinh sau vài lượt; túi đầy thì hộp ở lại', () => {
    const s = setup({ 0: 3 }, 2);
    s.boxes = [tileIndex(MAP, 0, 5)];
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.inventory[0]).toHaveLength(1);
    expect(ITEMS).toHaveProperty([r.state.inventory[0][0]]);
    expect(r.state.boxes).toEqual([]);
    expect(r.state.boxDue).toEqual([s.turnCount + ITEM_RULES.respawnTurns]);

    let next = r.state;
    const rng = makeRng(3);
    // hộp sinh ở lần chuyển lượt đầu tiên từ mốc hẹn (lượt thêm do tung 6 không tính)
    const due = s.turnCount + ITEM_RULES.respawnTurns;
    let spawned = false;
    while (!spawned) {
      const step = apply(next, chooseAction(next, 'easy', rng));
      next = step.state;
      spawned = step.events.some((e) => e.type === 'box_spawned');
      expect(next.turnCount).toBeLessThan(due + 4);
    }
    expect(next.turnCount).toBeGreaterThanOrEqual(due);

    s.inventory[0] = Array(ITEM_RULES.capacity).fill('item.phu_thuc_ngua');
    const full = apply(s, { type: 'move', pieceId: 0 });
    expect(full.state.boxes).toHaveLength(1);
    expect(full.events.map((e) => e.type)).not.toContain('item_gained');
  });
});

describe('dùng vật phẩm', () => {
  it('dùng xong rời túi, mỗi lượt một cái', () => {
    const s = setup({ 0: 10 });
    s.inventory[0] = ['item.phu_khien_men', 'item.phu_khien_men'];
    const r = apply(s, { type: 'use_item', slot: 0, target: 0 });
    expect(r.state.inventory[0]).toHaveLength(1);
    expect(r.state.effects).toHaveLength(1);
    expect(itemOptions(r.state)).toEqual([]);
    expect(() => apply(r.state, { type: 'use_item', slot: 0, target: 0 })).toThrow();
  });

  it('cộng xúc xắc cứu được lượt bí', () => {
    const s = setup({});
    s.inventory[0] = ['item.phu_thuc_ngua'];
    s.turn = { ...s.turn, phase: 'MOVE', dice: [5], natural: [5], moves: [], legal: [] };
    const r = apply(s, { type: 'use_item', slot: 0 }); // 5 + 1 = 6: ra quân được
    expect(r.state.turn.legal.length).toBeGreaterThan(0);
  });
});

describe('bẫy', () => {
  const trapped = () => {
    // ghế 0 đặt bẫy tại quân 0 (prog 20), còn quân 1 để có lượt đi
    let s = setup({ 0: 20, 4: behind(20, 3) });
    s.inventory[0] = ['item.phu_re_cuon'];
    s = apply(s, { type: 'use_item', slot: 0, target: 0 }).state;
    s.pieces[0].prog = 30; // quân chủ bẫy đã đi khỏi
    setRoll(s, 1, 3);
    return s;
  };

  it('đối thủ dừng đúng ô thì bị lùi và bẫy mất', () => {
    const s = trapped();
    const from = s.pieces[4].prog + 3;
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'trap_triggered', owner: 0, pieceId: 4, from, to: from - 6 }));
    expect(r.state.pieces[4].prog).toBe(from - 6);
    expect(r.state.traps).toEqual([]);
  });

  it('khiên chặn được bẫy', () => {
    const s = trapped();
    s.effects = [{ kind: 'shield', pieceId: 4, turns: 2 }];
    const from = s.pieces[4].prog + 3;
    expect(apply(s, { type: 'move', pieceId: 4 }).state.pieces[4].prog).toBe(from);
  });

  it('người khác không thấy bẫy, không thấy túi đồ, sự kiện cũng bị che', () => {
    let s = setup({ 0: 20 });
    s.inventory[0] = ['item.phu_re_cuon', 'item.phu_thuc_ngua'];
    const r = apply(s, { type: 'use_item', slot: 0, target: 0 });
    s = r.state;
    expect(viewFor(s, 0).traps).toHaveLength(1);
    expect(viewFor(s, 0).inventory[0]).toEqual(['item.phu_thuc_ngua']);
    for (const viewer of [1, 'spectator'] as const) {
      const view = viewFor(s, viewer);
      expect(view.traps).toEqual([]);
      expect(view.inventory[0]).toEqual(['']); // chỉ biết số món
      expect(view).not.toHaveProperty('loot');
      const events = filterEvents(r.events, viewer);
      expect(events).toHaveLength(r.events.length);
      expect(JSON.stringify(events)).not.toContain('phu_re_cuon');
      expect(events.map((e) => e.type)).not.toContain('trap_placed');
      expect(events.find((e) => e.type === 'item_used')).toEqual({ type: 'item_used', seat: 0, itemId: null, target: undefined });
    }
  });

  it('bot nhìn cùng một trạng thái dù đối thủ giấu gì', () => {
    const s = setup({ 0: 10, 4: 0 });
    const other = setup({ 0: 10, 4: 0 });
    other.traps = [{ tile: 3, owner: 1, back: 6 }];
    other.inventory[1] = ['item.phu_thuc_ngua'];
    s.inventory[1] = ['item.phu_hat_lui'];
    expect(redactFor(other, 0)).toEqual(redactFor(s, 0));
    expect(redactFor(s, 0).loot).not.toEqual(s.loot);
  });
});

it('trận bot có vật phẩm kết thúc được, không quá hai quân một ô, và phát lại đúng', () => {
  const characters = { 0: 'c01', 1: 'c02', 2: 'c03', 3: 'c04' } as const;
  const config = RULE_PRESETS['chuan-viet'];
  const seats: Seat[] = [0, 1, 2, 3];
  let used = 0, triggered = 0;
  for (let game = 0; game < 25; game++) {
    let s = createMatch({ seats, config, seed: 100 + game, characters, items: true });
    const rng = makeRng(game);
    const actions: { action: Action }[] = [];
    for (let i = 0; s.status === 'playing' && i < 20000; i++) {
      const action = chooseAction(redactFor(s, s.turn.seat), 'medium', rng);
      expect(legalActions(s, s.turn.seat)).toContainEqual(expect.objectContaining({ type: action.type }));
      const r = apply(s, action);
      s = r.state;
      actions.push({ action });
      used += r.events.filter((e) => e.type === 'item_used').length;
      triggered += r.events.filter((e) => e.type === 'trap_triggered').length;
      for (const p of s.pieces) if (p.prog >= 0) expect(s.pieces.filter((o) => o.seat === p.seat && o.prog === p.prog).length).toBeLessThanOrEqual(2);
    }
    expect(s.status).toBe('finished');
    if (game === 0) {
      const again = replay({ engineVersion: ENGINE_VERSION, seed: 100, config, seats, mapId: s.mapId, characters, items: true,
        contentHash: contentHash(s.mapId, Object.values(characters), true), actions });
      expect(again).toEqual(s);
    }
  }
  expect(used).toBeGreaterThan(50);
  expect(triggered).toBeGreaterThan(0);
});
