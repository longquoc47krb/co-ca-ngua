// Hàng đợi lời bình: thuần logic (không DOM, không âm thanh) để kiểm thử được. Không chặn gameplay.
import { ANNOUNCER, comboId, type AnnounceId } from '@ccn/engine';

export interface AnnounceInput { /** mã hành động duy nhất: cùng mã chỉ phát một lần */ key: string; ids: AnnounceId[]; seat: number; name: string; streak?: number }
export interface Announcement {
  key: string; main: AnnounceId; /** danh hiệu phụ hiện dưới băng chính */ subs: AnnounceId[];
  seat: number; name: string; streak?: number;
  /** tăng khi nâng cấp tại chỗ: phát âm mới nhưng không diễn lại hoạt ảnh vào */ rev: number;
}
const MAX_WAITING = 4;
const prio = (id: AnnounceId) => ANNOUNCER.events[id].priority;
const COMBOS = new Set([2, 3, 4, 5, 6, 7, 8].map((n) => comboId(n)));
const isCombo = (a: Announcement) => COMBOS.has(a.main);
/** dòng phụ không nhắc lại danh hiệu chính và các cấp combo đã bị vượt */
const merge = (a: AnnounceId[], b: AnnounceId[], main: AnnounceId) => [...new Set([...a, ...b])].filter((x) => x !== main && !COMBOS.has(x));

/** Đổi cấp ngay trên băng đang hiện (chiến thắng thì luôn diễn đủ màn vào). */
export const isUpgrade = (a: Announcement) => a.rev > 0 && a.main !== 'victory';

export class AnnouncerQueue {
  current: Announcement | null = null;
  private waiting: Announcement[] = [];
  private seen = new Set<string>();

  /** `show` / `upgrade`: băng đang hiện đã đổi. */
  push(input: AnnounceInput): 'show' | 'upgrade' | 'queued' | 'duplicate' {
    if (!input.ids.length || this.seen.has(input.key)) return 'duplicate';
    this.seen.add(input.key);
    if (this.seen.size > 500) this.seen.delete(this.seen.values().next().value!);
    const [main, ...subs] = [...input.ids].sort((a, b) => prio(b) - prio(a));
    const item: Announcement = { key: input.key, main, subs, seat: input.seat, name: input.name, streak: input.streak, rev: 0 };
    const cur = this.current;
    if (!cur) { this.current = item; return 'show'; }
    if (main === 'victory') {
      // kết thúc trận: hiện ngay, những gì đang chờ thành dòng phụ
      const rest = [cur, ...this.waiting].flatMap((a) => [a.main, ...a.subs]);
      this.waiting = [];
      this.current = { ...item, subs: merge(subs, rest, main).slice(0, 3), rev: cur.rev + 1 };
      return 'upgrade';
    }
    // cùng người, combo lên cấp: đổi ngay trên băng đang hiện
    if (cur.seat === item.seat && isCombo(cur) && isCombo(item) && prio(main) >= prio(cur.main)) {
      this.current = { ...item, subs: merge(cur.subs, subs, main), rev: cur.rev + 1 };
      return 'upgrade';
    }
    this.waiting.push(item);
    this.waiting.sort((a, b) => prio(b.main) - prio(a.main));
    if (this.waiting.length > MAX_WAITING) this.waiting.length = MAX_WAITING; // đầy thì bỏ cái ít quan trọng nhất
    return 'queued';
  }
  /** Băng đang hiện đã xong: lấy cái kế tiếp. */
  next(): Announcement | null { this.current = this.waiting.shift() ?? null; return this.current; }
  get pending() { return this.waiting.length; }
  /** Trận mới hoặc nối lại: bỏ hết, nhưng vẫn nhớ mã đã phát để không diễn lại. */
  clear() { this.current = null; this.waiting = []; }
}
