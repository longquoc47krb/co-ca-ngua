import { describe, expect, it } from 'vitest';
import {
  apply, catchUpLevel, createMatch, drawChoices, effectiveProgress, endPersonalTurn, getMap, ITEM_CONFIG, ITEMS, maybePityDraft, noteCaptured,
  playerProgress, rarityProbabilities, RULE_PRESETS, standing, type GameEvent, type MatchState,
} from '../src';

const L = getMap('san-dinh').loopLength;
const game = (seats: (0 | 1 | 2 | 3)[] = [0, 1]) => createMatch({ seats, config: RULE_PRESETS.nhanh, seed: 5, items: true });
const set = (s: MatchState, seat: number, progs: number[]) => progs.forEach((p, i) => { s.pieces[seat * 4 + i].prog = p; });

describe('tiến độ người chơi', () => {
  it('0 khi chưa xuất quân; quân ra chuồng được tính một lần; về đích ≥ đang đi', () => {
    const s = game();
    set(s, 0, [-1, -1, -1, -1]);
    expect(playerProgress(s, 0)).toBe(0);
    set(s, 0, [0, -1, -1, -1]);
    const spawned = playerProgress(s, 0);
    expect(spawned).toBeGreaterThan(0);
    set(s, 0, [L - 1, -1, -1, -1]);
    const far = playerProgress(s, 0);
    expect(far).toBeGreaterThan(spawned);
    set(s, 0, [L + 5, -1, -1, -1]);
    expect(playerProgress(s, 0)).toBeGreaterThan(far);
    set(s, 0, [L + 5, L + 5, L + 5, L + 5]);
    expect(playerProgress(s, 0)).toBeLessThanOrEqual(100);
  });

  it('bị đá về chuồng thì tiến độ giảm', () => {
    const s = game();
    set(s, 0, [30, -1, -1, -1]);
    const before = playerProgress(s, 0);
    set(s, 0, [-1, -1, -1, -1]);
    expect(playerProgress(s, 0)).toBeLessThan(before);
  });
});

describe('hỗ trợ người thua (catch-up)', () => {
  it('bốn mức theo chênh lệch tiến độ', () => {
    const c = ITEM_CONFIG.catchUp;
    expect(catchUpLevel(0)).toBe(0);
    expect(catchUpLevel(c.lowGap)).toBe(0);
    expect(catchUpLevel(c.lowGap + 1)).toBe(1);
    expect(catchUpLevel(c.mediumGap + 1)).toBe(2);
    expect(catchUpLevel(c.highGap + 1)).toBe(3);
  });

  it('xếp hạng và mức hỗ trợ lấy từ tiến độ thật', () => {
    const s = game();
    set(s, 0, [L - 1, L - 1, L - 1, L - 1]);
    const lead = standing(s, 0), back = standing(s, 1);
    expect(lead.rank).toBe(1);
    expect(back.rank).toBe(2);
    expect(lead.level).toBe(0);
    expect(back.level).toBe(3);
  });

  it('xác suất độ hiếm nội suy, tổng bằng 1, người dẫn đầu ít hiếm hơn người sau cùng', () => {
    for (const players of [2, 3, 4]) {
      for (let rank = 1; rank <= players; rank++) {
        const p = rarityProbabilities(rank, players);
        expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
      }
      const first = rarityProbabilities(1, players), last = rarityProbabilities(players, players);
      expect(last[3] + last[4]).toBeGreaterThan(first[3] + first[4]);
    }
  });

  it('người đứng chót nhận vật phẩm hiếm nhiều hơn người dẫn đầu (thống kê)', () => {
    const s = game();
    set(s, 0, [L - 1, L - 1, L - 1, L - 1]);
    const high = (seat: 0 | 1) => {
      let n = 0;
      for (let i = 0; i < 1500; i++) for (const id of drawChoices(s, seat)) if (['rare', 'epic', 'legendary'].includes(ITEMS[id].rarity)) n += 1;
      return n;
    };
    expect(high(1)).toBeGreaterThan(high(0));
  });

  it('đầu trận không ra món hiếm nhiều như cuối trận', () => {
    const early = game();
    const late = game();
    set(late, 0, [40, 40, 40, 40]); set(late, 1, [40, 40, 40, 40]);
    const rare = (s: MatchState) => {
      let n = 0;
      for (let i = 0; i < 1500; i++) for (const id of drawChoices(s, 0)) if (['epic', 'legendary'].includes(ITEMS[id].rarity)) n += 1;
      return n;
    };
    expect(rare(early)).toBeLessThan(rare(late));
  });
});

describe('Pity và bù đắp', () => {
  const turn = (s: MatchState, seat: 0 | 1, events: GameEvent[] = []) => { s.turn.pickups = 0; endPersonalTurn(s, seat, events); return events; };

  it('không nhặt vật phẩm sau vài lượt thì được cộng điểm bù, có trần', () => {
    const s = game();
    for (let i = 0; i < ITEM_CONFIG.pity.bonusAfterTurns; i++) turn(s, 0);
    expect(s.pity[0].points).toBeGreaterThan(0);
    s.round += 100;
    for (let i = 0; i < 40; i++) { turn(s, 0); s.round += ITEM_CONFIG.pity.compensationCooldownRounds; }
    expect(s.pity[0].points).toBeLessThanOrEqual(ITEM_CONFIG.pity.maxPoints);
  });

  it('nhặt được vật phẩm thì bộ đếm về 0', () => {
    const s = game();
    turn(s, 0); turn(s, 0);
    s.turn.pickups = 1; endPersonalTurn(s, 0, []);
    expect(s.pity[0].turnsWithoutItem).toBe(0);
  });

  it('đủ lượt không có vật phẩm thì mở draft bảo đảm Common/Uncommon, rồi vào thời gian chờ', () => {
    const s = game();
    s.round = 50;
    s.pity[0] = { ...s.pity[0], turnsWithoutItem: ITEM_CONFIG.pity.guaranteedDraftAfterTurns, points: 3, lastCompensationRound: -99, capturedSince: false, capturedStreak: 0, turnsWithoutSpawn: 0 };
    const ev: GameEvent[] = [];
    maybePityDraft(s, 0, ev);
    expect(s.draft).not.toBeNull();
    expect(s.draft!.source).toBe('pity');
    for (const id of s.draft!.choices) expect(['common', 'uncommon']).toContain(ITEMS[id].rarity);
    expect(s.pity[0].lastCompensationRound).toBe(50);
    // cooldown: không mở lần hai ngay
    const d = s.draft; s.draft = null;
    s.pity[0].turnsWithoutItem = 99;
    maybePityDraft(s, 0, []);
    expect(s.draft).toBeNull();
    s.draft = d;
  });

  it('túi đầy thì không mở draft bảo đảm', () => {
    const s = game();
    s.round = 50;
    s.inventory[0] = ['item.phu_khien_men', 'item.phu_gieo_lai', 'item.phu_hat_lui', 'item.phu_ao_lua', 'item.wind_sandal', 'item.straw_hat'];
    s.pity[0].turnsWithoutItem = 99;
    maybePityDraft(s, 0, []);
    expect(s.draft).toBeNull();
  });

  it('đếm chuỗi bị đá liên tiếp', () => {
    const s = game();
    noteCaptured(s, 0); turn(s, 0);
    noteCaptured(s, 0); turn(s, 0);
    expect(s.pity[0].capturedStreak).toBe(2);
    turn(s, 0);
    expect(s.pity[0].capturedStreak).toBe(0);
  });
});

describe('chống khai thác', () => {
  it('cố tình tụt tiến độ không làm tăng hỗ trợ: tiến độ hiệu lực giữ mức cao gần đây', () => {
    const s = game();
    set(s, 0, [40, 40, 40, 40]);
    turn0(s);
    const high = playerProgress(s, 0);
    set(s, 0, [-1, -1, -1, -1]);
    expect(playerProgress(s, 0)).toBe(0);
    expect(effectiveProgress(s, 0)).toBeGreaterThanOrEqual(high - ITEM_CONFIG.antiExploit.maxDropAllowance - 0.5);
  });

  it('người dẫn đầu nhiều bị giảm xác suất vật phẩm hiếm (anti-snowball)', () => {
    const solo = game(), ahead = game();
    set(ahead, 0, [L - 1, L - 1, L - 1, L - 1]);
    const rare = (s: MatchState) => {
      let n = 0;
      for (let i = 0; i < 1500; i++) for (const id of drawChoices(s, 0)) if (['rare', 'epic', 'legendary'].includes(ITEMS[id].rarity)) n += 1;
      return n;
    };
    set(solo, 0, [40, 40, 40, 40]); set(solo, 1, [40, 40, 40, 40]);
    expect(rare(ahead)).toBeLessThan(rare(solo));
  });

  it('draft được tạo từ RNG riêng: cùng hạt giống cho cùng kết quả', () => {
    const a = game(), b = game();
    expect(drawChoices(a, 0)).toEqual(drawChoices(b, 0));
  });

  it('apply không đổi trạng thái đầu vào khi nhặt vật phẩm (bất biến)', () => {
    const s = game();
    const snap = JSON.stringify(s.itemTiles);
    apply(s, { type: 'roll' });
    expect(JSON.stringify(s.itemTiles)).toBe(snap);
  });
});

function turn0(s: MatchState) { s.turn.pickups = 0; endPersonalTurn(s, 0, []); }
