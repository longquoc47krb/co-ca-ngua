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
    expect(w.some((x) => x.kind === 'similar_team_color' && x.teamId === 'thanh_long')).toBe(true);
    expect(colorWarnings('#fb7185').some((x) => x.teamId === 'chu_tuoc')).toBe(true);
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
    expect(ids.map((i) => i.teamId)).toEqual(['thanh_long', 'chu_tuoc', 'thanh_long', 'chu_tuoc']);
    // ghế 3 (Chu Tước) chọn đúng màu Thanh Long: đội không đổi
    const swap = buildIdentities(seats.map((s) => ({ ...s, color: s.seat === 3 ? '#38bdf8' : s.color })), { teams: true });
    expect(swap[3].teamId).toBe('chu_tuoc');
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

import { cleanTeamName, teamCaptainSeat } from '../src';
describe('tên đội, đội trưởng', () => {
  it('cleanTeamName làm sạch và giới hạn độ dài', () => {
    expect(cleanTeamName('  A   B ')).toBe('A B');
    expect(cleanTeamName('<x>')).toBe('x');
    expect(cleanTeamName('   ')).toBeNull();
    expect(cleanTeamName(5)).toBeNull();
    expect([...cleanTeamName('á'.repeat(30))!]).toHaveLength(16);
  });
  it('đội trưởng là người thật ngồi ghế thấp nhất của đội', () => {
    const seats = [{ seat: 0, kind: 'bot' }, { seat: 1, kind: 'human' }, { seat: 2, kind: 'human' }, { seat: 3, kind: 'human' }];
    expect(teamCaptainSeat(seats, 0)).toBe(2);
    expect(teamCaptainSeat(seats, 1)).toBe(1);
    expect(teamCaptainSeat([{ seat: 0, kind: 'bot' }, { seat: 2, kind: 'bot' }], 0)).toBeNull();
  });
});

import { teamArtOf, teamIdentityOf } from '../src';
describe('danh tính đội = Tứ Linh', () => {
  it('mặc định Thanh Long | Chu Tước; chọn được bất kỳ trong bốn; id lạ về mặc định', () => {
    expect([0, 1, 2, 3].map((s) => teamIdentityOf(s))).toEqual(['thanh_long', 'chu_tuoc', 'thanh_long', 'chu_tuoc']);
    expect(teamIdentityOf(0, ['huyen_vu', null])).toBe('huyen_vu');
    expect(teamIdentityOf(2, ['huyen_vu', null])).toBe('huyen_vu'); // cùng đội
    expect(teamIdentityOf(1, ['huyen_vu', 'bach_ho'])).toBe('bach_ho');
    expect(teamIdentityOf(0, ['rong_den', null])).toBe('thanh_long');
  });
  it('bộ hình: mỗi danh tính trỏ tới bộ hình của mình; danh tính không có hình thì theo ô đội', () => {
    expect(teamArtOf(0)).toBe('azure_dragon');
    expect(teamArtOf(1)).toBe('crimson_phoenix');
    expect(teamArtOf(0, ['chu_tuoc', null])).toBe('crimson_phoenix'); // Chu Tước có hình riêng
    expect(teamArtOf(0, ['huyen_vu', null])).toBe('huyen_vu');        // đã có hình riêng (Codex v2)
    expect(teamArtOf(1, [null, 'bach_ho'])).toBe('bach_ho');
  });
  it('cảnh báo màu gần màu đội theo danh tính đang dùng', () => {
    expect(colorWarnings('#e2e8f0', [], ['bach_ho']).some((x) => x.teamId === 'bach_ho')).toBe(true);
    expect(colorWarnings('#e2e8f0', [], ['thanh_long']).some((x) => x.kind === 'similar_team_color')).toBe(false);
  });
});
