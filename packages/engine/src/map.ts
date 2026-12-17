import type { MapDef, PlayerMapDef, Seat, TileDef } from './types';

/**
 * Bản đồ Sân đình: đường vòng 48 ô (12 ô mỗi cạnh) là chu vi lưới 13×13, đi theo chiều kim đồng hồ.
 * Cửa chuồng của ghế i nằm giữa cạnh i (chỉ số 12i+6), ô xuất quân ngay sau đó (12i+7),
 * nên từ ô xuất quân đi đúng 47 bước là tới cửa chuồng của chính mình.
 */
const SIDE = 12;
const LOOP = SIDE * 4;
const SIZE = SIDE + 1; // 13

function ringPos(k: number): [number, number] {
  const side = Math.floor(k / SIDE) % 4;
  const o = k % SIDE;
  switch (side) {
    case 0: return [o, 0];
    case 1: return [SIDE, o];
    case 2: return [SIDE - o, SIDE];
    default: return [0, SIDE - o];
  }
}

const tid = (k: number) => `t${((k % LOOP) + LOOP) % LOOP}`;

function rotate(p: [number, number], quarter: number): [number, number] {
  // quay quanh tâm (6,6) theo chiều kim đồng hồ (trục y hướng xuống)
  const c = SIDE / 2;
  let x = p[0] - c, y = p[1] - c;
  for (let i = 0; i < quarter; i++) { const nx = -y, ny = x; x = nx; y = ny; }
  return [x + c, y + c];
}

export function buildSanDinhMap(): MapDef {
  const tiles: TileDef[] = [];
  for (let k = 0; k < LOOP; k++) {
    const seatOfGate = k % SIDE === 6 ? ((Math.floor(k / SIDE)) as Seat) : undefined;
    const seatOfSpawn = k % SIDE === 7 ? ((Math.floor(k / SIDE)) as Seat) : undefined;
    tiles.push({
      id: tid(k),
      type: seatOfGate !== undefined ? 'gate' : seatOfSpawn !== undefined ? 'spawn' : 'normal',
      next: [tid(k + 1)],
      pos: ringPos(k),
      owner: seatOfGate ?? seatOfSpawn,
    });
  }
  const players = {} as Record<Seat, PlayerMapDef>;
  for (let s = 0; s < 4; s++) {
    const seat = s as Seat;
    const home: string[] = [];
    const homePos: [number, number][] = [];
    for (let h = 1; h <= 6; h++) {
      home.push(`h${seat}_${h}`);
      // cột đích đi từ cửa chuồng vào tâm, dừng cách tâm 1 ô
      homePos.push(rotate([SIDE / 2, h * (5 / 6)], seat));
    }
    const yardCenter = rotate([SIDE * 0.72, SIDE * 0.28], seat);
    const yardPos: [number, number][] = [
      [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7],
    ].map(([dx, dy]) => [yardCenter[0] + dx, yardCenter[1] + dy] as [number, number]);
    players[seat] = { spawn: tid(SIDE * seat + 7), gate: tid(SIDE * seat + 6), home, homePos, yardPos };
  }
  return { id: 'san-dinh', name: 'Sân đình', size: SIZE, tiles, players, loopLength: LOOP };
}

const MAPS: Record<string, MapDef> = { 'san-dinh': buildSanDinhMap() };
export function getMap(id: string): MapDef {
  const m = MAPS[id];
  if (!m) throw new Error(`Unknown map ${id}`);
  return m;
}

/** Chỉ số ô vòng của (ghế, prog) với 0 ≤ prog < loop */
export function tileIndex(seat: Seat, prog: number, loop = LOOP): number {
  return (SIDE * seat + 7 + prog) % loop;
}
export const LOOP_LENGTH = LOOP;
export const HOME_STEPS = 6;

import type { Piece } from './types';

/** Toạ độ lưới của một quân (dùng để vẽ 3D). k = thứ tự quân trong chuồng (0..3) */
export function piecePosition(map: MapDef, piece: Piece): [number, number] {
  const pm = map.players[piece.seat];
  if (piece.prog < 0) return pm.yardPos[piece.id % 4];
  if (piece.prog < map.loopLength) return map.tiles[tileIndex(piece.seat, piece.prog, map.loopLength)].pos;
  return pm.homePos[piece.prog - map.loopLength];
}
export function progPosition(map: MapDef, seat: Seat, prog: number, k = 0): [number, number] {
  return piecePosition(map, { id: seat * 4 + k, seat, prog });
}
