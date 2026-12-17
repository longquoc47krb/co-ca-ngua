import { MAPS } from '@ccn/content';
import type { MapDef, Piece, Seat } from './types';

/** Bản đồ là dữ liệu trong @ccn/content; engine chỉ đọc. */
export function getMap(id: string): MapDef {
  const m = MAPS[id];
  if (!m) throw new Error(`Unknown map ${id}`);
  return m;
}

/** Chỉ số ô vòng của (ghế, prog) với 0 ≤ prog < loopLength */
export function tileIndex(map: MapDef, seat: Seat, prog: number): number {
  return (map.players[seat].spawnIndex + prog) % map.loopLength;
}

/** Toạ độ lưới của một quân (dùng để vẽ 3D). k = thứ tự quân trong chuồng (0..3) */
export function piecePosition(map: MapDef, piece: Piece): [number, number] {
  const pm = map.players[piece.seat];
  if (piece.prog < 0) return pm.yardPos[piece.id % 4];
  if (piece.prog < map.loopLength) return map.tiles[tileIndex(map, piece.seat, piece.prog)].pos;
  return pm.homePos[piece.prog - map.loopLength];
}
export function progPosition(map: MapDef, seat: Seat, prog: number, k = 0): [number, number] {
  return piecePosition(map, { id: seat * 4 + k, seat, prog });
}
