// Mốc thời gian của một lần lời bình: dùng chung cho CSS, canvas và âm thanh để khớp nhau.
import { ANNOUNCER, type AnnounceFx, type AnnounceId } from '@ccn/engine';

/** Núm chỉnh của Debug Panel; trong game thật giữ nguyên mặc định. */
export const tuning: { speed: number; density: number; durationMs: number; fx: Partial<Record<AnnounceId, AnnounceFx | 'combo'>> } = { speed: 1, density: 1, durationMs: 0, fx: {} };

export interface Timeline {
  /** tổng thời gian hiện, gồm cả lúc thoát */ ms: number;
  wingsAt: number; emblemAt: number;
  /** chữ đập vào: lúc phát giọng đọc, tiếng va chạm, rung bàn */ textAt: number;
  burstAt: number; exitMs: number; /** tốc độ diễn (1 = bình thường) */ speed: number;
}
export const fxOf = (id: AnnounceId): AnnounceFx | 'combo' => tuning.fx[id] ?? ANNOUNCER.events[id].fx ?? 'combo';

export function timeline(ms: number, upgraded: boolean, reduced: boolean): Timeline {
  if (reduced) return { ms, wingsAt: 0, emblemAt: 0, textAt: 0, burstAt: 0, exitMs: 200, speed: 1 };
  const k = 1 / tuning.speed;
  // nâng cấp tại chỗ: không tụ năng lượng lại, đập thẳng vào cấp mới
  const at = upgraded ? { wingsAt: 0, emblemAt: 30, textAt: 60, burstAt: 110 } : { wingsAt: 140, emblemAt: 240, textAt: 380, burstAt: 460 };
  return { ms, wingsAt: at.wingsAt * k, emblemAt: at.emblemAt * k, textAt: at.textAt * k, burstAt: at.burstAt * k, exitMs: Math.min(320 * k, ms * 0.3), speed: tuning.speed };
}
