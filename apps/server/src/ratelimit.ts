/** Giới hạn tần suất cửa sổ trượt, tự dọn khóa cũ để bộ nhớ không phình. */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  private lastSweep = 0;

  constructor(private now: () => number = Date.now) {}

  /** Ghi một lần gọi; true nếu vượt `max` trong `windowMs`. */
  limited(key: string, max: number, windowMs: number): boolean {
    const t = this.now();
    this.sweep(t, windowMs);
    const arr = (this.hits.get(key) ?? []).filter((x) => t - x < windowMs);
    arr.push(t);
    this.hits.set(key, arr);
    return arr.length > max;
  }

  get size() { return this.hits.size; }

  private sweep(t: number, windowMs: number) {
    if (t - this.lastSweep < 60_000) return;
    this.lastSweep = t;
    for (const [k, arr] of this.hits) {
      if (arr.length === 0 || t - arr[arr.length - 1]! >= Math.max(windowMs, 3600_000)) this.hits.delete(k);
    }
  }
}

export const limiter = new RateLimiter();

/** Hạn mức mỗi sự kiện socket: [số lần, cửa sổ ms]. Sự kiện không liệt kê dùng DEFAULT. */
export const SOCKET_LIMITS: Record<string, [number, number]> = {
  'room:create': [5, 60_000],
  'room:join': [20, 60_000],
  'room:list': [30, 10_000],
  'game:action': [60, 10_000],
  'match:resync': [10, 10_000],
  'friends:search': [15, 10_000],
  'friends:add': [10, 60_000],
  'friends:send': [20, 10_000],
  'friends:invite': [10, 60_000],
};
export const SOCKET_DEFAULT: [number, number] = [40, 10_000];
export const HTTP_LIMIT: [number, number] = [300, 60_000];
export const SOCKET_CONNECT_LIMIT: [number, number] = [30, 60_000];
