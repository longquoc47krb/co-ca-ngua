// Đặt bẫy bằng cách chạm ô: đổi các phương án (quân, số ô lùi) của engine thành danh sách ô trên bàn.
/** `targets2[quân]` là các số ô lùi được phép. Hai quân cùng với tới một ô thì giữ một phương án: kết quả như nhau. */
export function trapTiles(targets2: Record<number, number[]>, tileOf: (pieceId: number, back: number) => number) {
  const byTile = new Map<number, { piece: number; back: number }>();
  for (const [id, backs] of Object.entries(targets2)) {
    for (const back of backs) {
      const tile = tileOf(Number(id), back);
      if (!byTile.has(tile)) byTile.set(tile, { piece: Number(id), back });
    }
  }
  return [...byTile].map(([tile, pick]) => ({ value: pick.piece * 100 + pick.back, center: 0, tiles: [tile] }));
}
export const trapPick = (value: number) => ({ piece: Math.floor(value / 100), back: value % 100 });
