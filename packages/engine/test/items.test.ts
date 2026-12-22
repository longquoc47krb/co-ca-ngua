import { describe, expect, it } from 'vitest';
import {
  apply, chooseAction, contentHash, createMatch, ENGINE_VERSION, filterEvents, getMap, itemOptions, ITEM_CONFIG, ITEMS, isSymmetric, itemTileLayout, validateAction,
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
  s.itemTiles = [];
  s.energy = { 0: 100, 1: 100, 2: 100, 3: 100 }; // đủ năng lượng để thử vật phẩm, không phụ thuộc số khởi đầu trong dữ liệu cân bằng
  for (const [id, prog] of Object.entries(progs)) s.pieces[Number(id)].prog = prog;
  s.turn.seat = 0;
  if (dice !== undefined) setRoll(s, 0, dice);
  return s;
}
/** quân 4 (ghế 1) đặt ở vị trí còn cách ô `prog` của ghế 0 đúng `gap` bước */
const behind = (prog: number, gap: number) =>
  (tileIndex(MAP, 0, prog) - gap - MAP.players[1].spawnIndex + MAP.loopLength) % MAP.loopLength;

describe('ô vật phẩm cố định', () => {
  it('tám ô đối xứng, chỉ ở ô thường, trên cả hai bàn', () => {
    for (const id of ['san-dinh', 'san-dinh-56']) {
      const tiles = itemTileLayout(id);
      const map = getMap(id);
      expect(tiles).toHaveLength(ITEM_CONFIG.spawn.tileCount);
      expect(new Set(tiles).size).toBe(tiles.length);
      expect(isSymmetric(id, tiles)).toBe(true);
      for (const t of tiles) expect(map.tiles[t].type).toBe('normal');
      // mỗi ghế có số ô như nhau trong phần vòng của mình, và cách ô xuất quân như nhau
      const seats = Object.values(map.players).map((p) => p.spawnIndex);
      const dist = (seat: number) => tiles.map((t) => (t - seats[seat] + map.loopLength) % map.loopLength).filter((d) => d < map.loopLength / 4).sort((a, b) => a - b);
      for (const k of [1, 2, 3]) expect(dist(k)).toEqual(dist(0));
    }
  });

  it('trận có vật phẩm mở với đủ ô sẵn sàng; trận không vật phẩm thì không có ô', () => {
    const s = createMatch({ seats: [0, 1], config: RULE_PRESETS.nhanh, seed: 7, items: true });
    expect(s.itemTiles).toHaveLength(ITEM_CONFIG.spawn.tileCount);
    expect(s.itemTiles.every((t) => t.status === 'AVAILABLE')).toBe(true);
    expect(createMatch({ seats: [0, 1], config: RULE_PRESETS.nhanh, seed: 7 }).itemTiles).toEqual([]);
  });

  it('dừng đúng ô bằng xúc xắc thì được chọn 1 trong 3; ô hồi sau hai vòng', () => {
    const s = setup({ 0: 3 }, 2);
    s.itemTiles = [{ tile: tileIndex(MAP, 0, 5), status: 'AVAILABLE' }];
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.draft).not.toBeNull();
    expect(r.state.draft!.choices.length).toBeGreaterThan(0);
    expect(new Set(r.state.draft!.choices).size).toBe(r.state.draft!.choices.length);
    expect(r.state.itemTiles[0].status).toBe('CLAIMED');
    expect(r.state.inventory[0]).toHaveLength(0);
    expect(r.state.turn.phase).toBe('MOVE'); // lượt dừng chờ chọn
    const pick = r.state.draft!.choices[0];
    const done = apply(r.state, { type: 'draft_pick', draftId: r.state.draft!.id, itemId: pick });
    expect(done.state.inventory[0]).toEqual([pick]);
    expect(done.state.draft).toBeNull();
    expect(done.state.itemTiles[0]).toMatchObject({ status: 'RESPAWNING', readyRound: s.round + ITEM_CONFIG.spawn.respawnRounds });
    expect(done.events.map((e) => e.type)).toContain('item_gained');
  });

  it('đi ngang ô không nhặt; ô đã nhặt không nhặt lại cho tới khi hồi', () => {
    const s = setup({ 0: 3 }, 4);
    s.itemTiles = [{ tile: tileIndex(MAP, 0, 5), status: 'AVAILABLE' }];
    const pass = apply(s, { type: 'move', pieceId: 0 });
    expect(pass.state.draft).toBeNull();
    expect(pass.state.itemTiles[0].status).toBe('AVAILABLE');
    const t = setup({ 0: 3 }, 2);
    t.itemTiles = [{ tile: tileIndex(MAP, 0, 5), status: 'RESPAWNING', readyRound: 99 }];
    expect(apply(t, { type: 'move', pieceId: 0 }).state.draft).toBeNull();
  });

  it('ô hồi lại vào đầu vòng mới, đúng số vòng', () => {
    let s = setup({}, undefined);
    s.itemTiles = [{ tile: 12, status: 'RESPAWNING', readyRound: s.round + 2 }];
    const rng = makeRng(5);
    let spawnedAtRound = -1;
    for (let i = 0; i < 400 && spawnedAtRound < 0 && s.status === 'playing'; i++) {
      const r = apply(s, chooseAction(s, 'easy', rng));
      s = r.state;
      s.itemTiles = s.itemTiles.map((t) => (t.tile === 12 ? t : t)); // chỉ theo dõi ô 12
      if (r.events.some((e) => e.type === 'item_tile_spawned' && e.tile === 12)) spawnedAtRound = s.round;
    }
    expect(spawnedAtRound).toBeGreaterThanOrEqual(3);
  });

  it('đã nhặt một vật phẩm trong lượt này thì nước đi xúc xắc sau vẫn nhặt được', () => {
    const s = setup({ 0: 3, 1: 4 }, 2);
    s.itemTiles = [{ tile: tileIndex(MAP, 0, 5), status: 'AVAILABLE' }, { tile: tileIndex(MAP, 0, 6), status: 'AVAILABLE' }];
    s.turn.pickups = 1;
    const r = apply(s, { type: 'move', pieceId: 0 });
    expect(r.state.draft).not.toBeNull();
    expect(r.state.itemTiles[0].status).toBe('CLAIMED');
    expect(r.state.turn.pickups).toBe(2);
  });
});

describe('chọn 1 trong 3 và túi đồ', () => {
  const withDraft = (bag: string[] = []) => {
    const s = setup({ 0: 3 }, 2);
    s.itemTiles = [{ tile: tileIndex(MAP, 0, 5), status: 'AVAILABLE' }];
    s.inventory[0] = bag;
    return apply(s, { type: 'move', pieceId: 0 }).state;
  };

  it('chỉ chọn được một lần: yêu cầu trùng bị từ chối, không thể nhận hai vật phẩm', () => {
    const s = withDraft();
    const id = s.draft!.id;
    const a = apply(s, { type: 'draft_pick', draftId: id, itemId: s.draft!.choices[0] });
    expect(() => apply(a.state, { type: 'draft_pick', draftId: id, itemId: s.draft!.choices[1] ?? s.draft!.choices[0] })).toThrow();
    expect(a.state.inventory[0]).toHaveLength(1);
  });

  it('không chọn món ngoài danh sách, không bỏ qua khi túi còn chỗ, mọi hành động khác bị chặn khi đang chọn', () => {
    const s = withDraft();
    expect(() => apply(s, { type: 'draft_pick', draftId: s.draft!.id, itemId: 'item.khong_co' })).toThrow();
    expect(() => apply(s, { type: 'draft_pick', draftId: s.draft!.id, itemId: null })).toThrow();
    expect(() => apply(s, { type: 'move', pieceId: 0 })).toThrow();
    expect(() => apply(s, { type: 'use_item', slot: 0 })).toThrow();
    expect(legalActions(s, 0).every((a) => a.type === 'draft_pick')).toBe(true);
    expect(() => validateAction(s, 1, { type: 'draft_pick', draftId: s.draft!.id, itemId: s.draft!.choices[0] })).toThrow(); // không phải lượt
  });

  it('hết giờ: tự lấy lựa chọn đầu; túi đầy thì giữ nguyên túi', () => {
    const s = withDraft();
    const t = apply(s, { type: 'draft_timeout', draftId: s.draft!.id });
    expect(t.state.inventory[0]).toEqual([s.draft!.choices[0]]);
    expect(t.events.map((e) => e.type)).toContain('item_draft_timeout');
    const full = withDraft(['item.phu_khien_men', 'item.phu_gieo_lai', 'item.phu_hat_lui', 'item.phu_ao_lua', 'item.wind_sandal', 'item.straw_hat']);
    const t2 = apply(full, { type: 'draft_timeout', draftId: full.draft!.id });
    expect(t2.state.inventory[0]).toEqual(['item.phu_khien_men', 'item.phu_gieo_lai', 'item.phu_hat_lui', 'item.phu_ao_lua', 'item.wind_sandal', 'item.straw_hat']);
    expect(t2.state.draft).toBeNull();
    expect(t2.state.itemTiles[0].status).toBe('RESPAWNING');
  });

  it('túi đầy: chọn thì phải nêu ô thay, hoặc bỏ qua; không tự xóa vật phẩm', () => {
    const bag = ['item.phu_khien_men', 'item.phu_gieo_lai', 'item.phu_hat_lui', 'item.phu_ao_lua', 'item.wind_sandal', 'item.straw_hat'];
    const s = withDraft(bag);
    const pick = s.draft!.choices[0];
    expect(() => apply(s, { type: 'draft_pick', draftId: s.draft!.id, itemId: pick })).toThrow();
    const rep = apply(s, { type: 'draft_pick', draftId: s.draft!.id, itemId: pick, replaceSlot: 1 });
    expect(rep.state.inventory[0][1]).toBe(pick);
    expect(rep.events.map((e) => e.type)).toContain('item_replaced');
    const skip = apply(s, { type: 'draft_pick', draftId: s.draft!.id, itemId: null });
    expect(skip.state.inventory[0]).toEqual(bag);
    expect(skip.events.map((e) => e.type)).toContain('item_discarded');
  });

  it('không đưa ra món đã chạm giới hạn trùng hoặc huyền thoại đã có', () => {
    const s = withDraft(['item.phu_khien_men', 'item.phu_khien_men', 'item.tui_than_tai']);
    expect(s.draft!.choices).not.toContain('item.phu_khien_men');
    expect(s.draft!.choices.some((id) => ITEMS[id].rarity === 'legendary')).toBe(false);
  });

  it('người xem khác không thấy lựa chọn; chủ lượt thấy', () => {
    const s = withDraft();
    expect(viewFor(s, 1).draft).toMatchObject({ seat: 0, choices: [] });
    expect(viewFor(s, 0).draft!.choices).toEqual(s.draft!.choices);
    const created = apply(setup({ 0: 3 }, 2), { type: 'move', pieceId: 0 }).events; // chưa có ô: không có draft
    expect(created.some((e) => e.type === 'item_draft_created')).toBe(false);
    const ev = [{ type: 'item_draft_created' as const, seat: 0 as const, draftId: 'd1', source: 'pickup' as const, choices: ['item.phu_khien_men'] }];
    expect(filterEvents(ev, 1)[0]).toMatchObject({ choices: [] });
    expect(filterEvents(ev, 0)[0]).toMatchObject({ choices: ['item.phu_khien_men'] });
  });

  it('người rời trận khi đang chọn: bỏ draft, ô vẫn hồi, trận đi tiếp', () => {
    const s = withDraft();
    const r = apply(s, { type: 'forfeit', seat: 0 });
    expect(r.state.draft).toBeNull();
    expect(r.state.itemTiles[0].status).toBe('RESPAWNING');
  });

  it('bot chọn được và trận có vật phẩm chạy hết, phát lại đúng', () => {
    const rng = makeRng(11);
    let s = createMatch({ seats: [0, 1, 2, 3], config: RULE_PRESETS.nhanh, seed: 21, items: true });
    const actions: Action[] = [];
    for (let i = 0; i < 4000 && s.status === 'playing'; i++) {
      const a = chooseAction(s, 'medium', rng);
      actions.push(a);
      s = apply(s, a).state;
    }
    expect(s.status).toBe('finished');
    expect(s.draft).toBeNull();
    for (const bag of Object.values(s.inventory)) expect(bag.length).toBeLessThanOrEqual(ITEM_CONFIG.inventory.maxSlots);
    const again = replay({ engineVersion: ENGINE_VERSION, seed: 21, config: RULE_PRESETS.nhanh, seats: [0, 1, 2, 3], actions: actions.map((action) => ({ action })), items: true, mapId: 'san-dinh' });
    expect(again.ranking).toEqual(s.ranking);
  });
});

describe('dùng vật phẩm', () => {
  it('dùng xong rời túi; không khoá nhóm nhưng vẫn chặn lần dùng vô ích', () => {
    const s = setup({ 0: 10 });
    s.inventory[0] = ['item.phu_khien_men', 'item.phu_khien_men'];
    const r = apply(s, { type: 'use_item', slot: 0, target: 0 });
    expect(r.state.inventory[0]).toHaveLength(1);
    expect(r.state.effects).toHaveLength(1);
    r.state.energy[0] = 0;
    expect(itemOptions(r.state)).toEqual([]); // hết năng lượng thì không dùng được
    r.state.energy[0] = 100;
    // quân 0 đã có khiên: lần dùng vô ích bị chặn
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
    s = apply(s, { type: 'use_item', slot: 0, target: 0, target2: 0 }).state;
    s.pieces[0].prog = 30; // quân chủ bẫy đã đi khỏi
    setRoll(s, 1, 3);
    return s;
  };

  it('đối thủ dừng đúng ô thì bị lùi và bẫy mất', () => {
    const s = trapped();
    const from = s.pieces[4].prog + 3;
    const r = apply(s, { type: 'move', pieceId: 4 });
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'trap_triggered', owner: 0, pieceId: 4, from, to: from - 3 }));
    expect(r.state.pieces[4].prog).toBe(from - 3);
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
    const r = apply(s, { type: 'use_item', slot: 0, target: 0, target2: 0 });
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
    other.traps = [{ tile: 3, owner: 1, expires: 99, back: 6 }];
    other.inventory[1] = ['item.phu_thuc_ngua'];
    s.inventory[1] = ['item.phu_hat_lui'];
    expect(redactFor(other, 0)).toEqual(redactFor(s, 0));
    expect(redactFor(s, 0).loot).not.toEqual(s.loot);
  });
});

it('trận bot có vật phẩm kết thúc được, không quá ba quân một ô, và phát lại đúng', () => {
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
      for (const p of s.pieces) if (p.prog >= 0) expect(s.pieces.filter((o) => o.seat === p.seat && o.prog === p.prog).length).toBeLessThanOrEqual(3);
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
