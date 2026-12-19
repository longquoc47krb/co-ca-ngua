// Kỹ năng V2 cũ của từng nhân vật: các bài kiểm thử V2 dùng chúng qua `skillOverrides` (V3 đã đổi kỹ năng mặc định).
export const LEGACY_SKILL: Record<string, string> = {
  c01: 'skill.thuc_ngua', c02: 'skill.khien_men', c03: 'skill.gieo_lai', c04: 'skill.hat_lui',
  c05: 'skill.re_cuon', c06: 'skill.dong_bang', c07: 'skill.song_nguoc', c08: 'skill.ao_lua',
};
export const legacyOverrides = (characters: Partial<Record<number, string>>) =>
  Object.fromEntries(Object.entries(characters).flatMap(([seat, c]) => (c && LEGACY_SKILL[c] ? [[seat, LEGACY_SKILL[c]]] : [])));
