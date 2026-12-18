import { createContext, useContext } from 'react';
import { seatLooks } from '@ccn/engine';
import { THEME } from './theme';

/** Màu 4 ghế của phòng / trận đang hiện; ngoài đó là màu gốc. */
export const Looks = createContext(seatLooks(THEME, []));
export const useLooks = () => useContext(Looks);
