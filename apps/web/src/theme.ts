import { THEMES } from '@ccn/engine';

export const THEME = THEMES['san-dinh'];
export const SEAT_CSS = THEME.seats.map((s) => s.color);
export const SEAT_NAME = THEME.seats.map((s) => s.name);
/** họa tiết giúp người mù màu phân biệt */
export const SEAT_PATTERN = THEME.seats.map((s) => s.pattern);
