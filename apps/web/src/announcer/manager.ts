// Nối hàng đợi với âm thanh, rung bàn và pháo giấy. Chỉ trình diễn những gì engine đã xác nhận.
import { ANNOUNCER, comboId } from '@ccn/engine';
import { create } from 'zustand';
import { assetsReady } from '../assets';
import { prefersReducedMotion, useCinematicSettings } from '../cinematic/settings';
import { preloadLayers } from './art';
import { duckMusic, hasAsset, playClip, playVoice, preloadPack, stopVoice } from '../sound';
import { AnnouncerQueue, isUpgrade, type AnnounceInput, type Announcement } from './queue';
import { timeline, tuning } from './timeline';

export const useAnnouncer = create<{ current: Announcement | null; /** thời gian hiện của băng này */ ms: number }>(() => ({ current: null, ms: 0 }));
const queue = new AnnouncerQueue();
let timer: ReturnType<typeof setTimeout> | undefined;
let impact: ReturnType<typeof setTimeout> | undefined;
let ducked = false;

/** Hiệu ứng ngoài băng rôn do nơi dùng cắm vào (rung bàn cờ, pháo giấy): manager không biết về bàn cờ. */
export const hooks: { shake: (strength: number) => void; confetti: () => void } = { shake: () => {}, confetti: () => {} };

function duck(on: boolean) { if (on !== ducked) { ducked = on; duckMusic(on); } }

const shortScreen = () => typeof matchMedia === 'function' && matchMedia('(max-height: 520px)').matches;

function present(a: Announcement) {
  const def = ANNOUNCER.events[a.main];
  // còn hàng chờ thì rút ngắn để thông báo không tụt xa sau ván đấu
  const full = tuning.durationMs || def.durationMs;
  const ms = queue.pending ? Math.min(full, 1100) : full;
  useAnnouncer.setState({ current: a, ms });
  duck(true);
  const reduced = prefersReducedMotion();
  clearTimeout(impact);
  impact = setTimeout(() => {
    // thiếu gói âm thanh thì im lặng ở đây: tiếng đá / combo sẵn có vẫn phát từ playback
    if (hasAsset(ANNOUNCER.assets.sfx)) playClip('announcer_sfx', a.main);
    playVoice(ANNOUNCER.assets.voice, a.main, def.priority);
    if (def.shake && !reduced && useCinematicSettings.getState().screenShake) hooks.shake(shortScreen() ? def.shake / 2 : def.shake);
    if (def.confetti) hooks.confetti();
  }, timeline(ms, isUpgrade(a), reduced).textAt);
  // tải trước lớp của bậc combo kế tiếp
  if (a.streak) preloadLayers([comboId(a.streak + 1)]);
  clearTimeout(timer);
  timer = setTimeout(() => {
    const next = queue.next();
    if (next) present(next);
    else { useAnnouncer.setState({ current: null }); duck(false); }
  }, ms);
}

export function submit(input: AnnounceInput) {
  const r = queue.push(input);
  if (r === 'show' || r === 'upgrade') present(queue.current!);
}
export function reset() {
  clearTimeout(timer);
  clearTimeout(impact);
  queue.clear();
  stopVoice();
  duck(false);
  useAnnouncer.setState({ current: null });
}
/** Có gói âm thanh riêng của announcer chưa (để tiếng đá khỏi chồng lên tiếng combo cũ). */
export const hasAnnouncerSfx = () => hasAsset(ANNOUNCER.assets.sfx);
export async function preloadAnnouncer() {
  await assetsReady();
  // chỉ các danh hiệu hay gặp; bậc cao hơn tải khi chuỗi đang tiến tới
  preloadLayers(['first_kick', 'double_kick', 'revenge', 'shutdown', 'not_today', 'dream_crusher', 'victory']);
  if (hasAsset(ANNOUNCER.assets.sfx)) void preloadPack('announcer_sfx');
  if (hasAsset(ANNOUNCER.assets.voice)) void preloadPack('announcer_voice');
}
