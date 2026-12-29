import { describe, expect, it } from 'vitest';
import { allied, buildIdentities, colorDistance, colorWarnings, contrastRatio, createMatch, normalizeHex, RULE_PRESETS, teamIdOf } from '../src';

describe('màu: tiện ích', () => {
  it('chuẩn hóa HEX', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex(' 38bdf8 ')).toBe('#38bdf8');
    for (const bad of ['', '#12', '#gggggg', '#1234567', null, 5]) expect(normalizeHex(bad)).toBeNull();
  });
  it('tương phản và khoảng cách', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(colorDistance('#ff0000', '#ff0000')).toBe(0);
    expect(colorDistance('#ff0000', '#0000ff')).toBeGreaterThan(50);
  });
});

describe('cảnh báo màu', () => {
  const kinds = (c: string, others: { seat: number; color: string }[] = []) => colorWarnings(c, others).map((w) => w.kind);
  it('hai người chọn màu gần nhau thì cảnh báo, khác nhau thì không', () => {
    expect(kinds('#e0453a', [{ seat: 1, color: '#e2473c' }])).toContain('similar_player');
    expect(kinds('#e0453a', [{ seat: 1, color: '#3b7de0' }])).not.toContain('similar_player');
  });
  it('màu trùng màu phe chỉ cảnh báo, không cấm', () => {
    const w = colorWarnings('#38bdf8');
    expect(w.some((x) => x.kind === 'similar_team_color' && x.teamId === 'azure_dragon')).toBe(true);
    expect(colorWarnings('#fb7185').some((x) => x.teamId === 'crimson_phoenix')).toBe(true);
  });
  it('màu trắng, đen và tương phản thấp', () => {
    expect(kinds('#ffffff')).toContain('low_contrast');      // mất trên ô sáng
    expect(kinds('#e9dfc3')).toContain('low_contrast');
    expect(kinds('#2f6b3a')).toContain('low_contrast');      // chìm vào cỏ
    expect(kinds('#a020f0')).not.toContain('low_contrast');  // cùng độ sáng với cỏ nhưng khác màu
    expect(kinds('#e0453a')).not.toContain('low_contrast');
    expect(kinds('#000000')).not.toContain('low_contrast');
  });
  it('HEX sai thì không cảnh báo gì', () => expect(colorWarnings('xyz')).toEqual([]));
});

describe('danh tính đội', () => {
  const seats = [{ seat: 0 as const, pid: 'p0', color: '#38bdf8' }, { seat: 1 as const, pid: 'p1' }, { seat: 2 as const, pid: 'p2', color: '#38BDF8' }, { seat: 3 as const, pid: 'p3', color: '#fb7185' }];
  it('đội theo ghế, không theo màu quân', () => {
    const ids = buildIdentities(seats, { teams: true });
    expect(ids.map((i) => i.teamId)).toEqual(['azure_dragon', 'crimson_phoenix', 'azure_dragon', 'crimson_phoenix']);
    // ghế 3 (Hỏa Phượng) chọn đúng màu Thiên Long: đội không đổi
    const swap = buildIdentities(seats.map((s) => ({ ...s, color: s.seat === 3 ? '#38bdf8' : s.color })), { teams: true });
    expect(swap[3].teamId).toBe('crimson_phoenix');
    expect(swap[3].teamColor?.toLowerCase()).toBe('#fb7185');
    expect(swap[3].playerColor).toBe('#38bdf8');
  });
  it('đồng đội ngồi đối diện; teammateId theo ghế', () => {
    const ids = buildIdentities(seats, { teams: true });
    expect(ids[0].teammateId).toBe('p2');
    expect(ids[1].teammateId).toBe('p3');
  });
  it('ký hiệu cá nhân khác nhau cho mỗi ghế kể cả khi cùng màu', () => {
    const same = buildIdentities(seats.map((s) => ({ ...s, color: '#ff0000' })), { teams: true });
    expect(new Set(same.map((i) => i.playerSymbol)).size).toBe(4);
  });
  it('không chơi theo đội: không có teamId', () => {
    const ids = buildIdentities(seats, {});
    expect(ids.every((i) => i.teamId === null && i.teammateId === null && i.teamColor === null)).toBe(true);
  });
  it('quan hệ đồng minh chỉ dựa vào teamId', () => {
    const state = createMatch({ seed: 1, seats: [0, 1, 2, 3], config: { ...RULE_PRESETS['chuan-viet'], teams: true } });
    expect(teamIdOf(state, 0)).toBe(teamIdOf(state, 2));
    expect(allied(state, 0, 2)).toBe(true);
    expect(allied(state, 0, 1)).toBe(false);
    const ffa = { config: { teams: false } };
    expect(allied(ffa, 0, 2)).toBe(false);
  });
  it('màu hỏng bị loại, về mặc định', () => expect(buildIdentities([{ seat: 0, color: 'zzz' }], {})[0].playerColor).toBeNull());
});
