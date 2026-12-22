// Bảng xếp hạng hiện tại trong trận: sắp theo điểm dẫn đầu (engine tính), bằng điểm thì giữ thứ tự ghế.
export interface Ranked<T> { row: T; rank: number }

/** Hạng 1..n theo điểm giảm dần; hai ghế bằng điểm cùng hạng. */
export function rankRows<T>(rows: T[], score: (row: T) => number): Ranked<T>[] {
  const sorted = [...rows].sort((a, b) => score(b) - score(a));
  let rank = 0;
  return sorted.map((row, i) => {
    if (i === 0 || score(row) !== score(sorted[i - 1])) rank = i + 1;
    return { row, rank };
  });
}
