// SkillCinematicManager + AnimationQueue + kho trạng thái trình diễn.
// Chỉ phản ánh kết quả đã được máy chủ xác nhận (sự kiện `skill_used`); không bao giờ quyết định kết quả chơi.
// Mỗi máy tự chạy theo tốc độ của mình, không chờ hay làm chậm người chơi khác; có giới hạn thời gian cứng.
import { create } from 'zustand';
import { CHARACTERS, CINEMATICS, SKILLS, type CinematicDef } from '@ccn/engine';
import { cinematicBus } from './bus';
import { duckMusic, sfx } from '../sound';
import { SkillAudio, audioId } from './audio';
import { CameraEffects } from './camera';
import { prefersReducedMotion, useCinematicSettings } from './settings';

export interface CinematicRun {
  id: number;
  seat: number;
  skillId: string;
  characterId: string;
  def: CinematicDef;
  ownerName: string;
  skillName: string;
  text: string;
  /** 0 = làm tối, 1 = lộ nhân vật, 2 = tích năng lượng, 3 = tung chiêu, 4 = mờ dần */
  phase: number;
  mode: 'full' | 'quick';
  /** hệ số rút gọn thời gian của lần chạy này */
  scale: number;
  dice?: { from?: number[]; to?: number[] };
  /** tăng mỗi khi tới thời điểm va chạm; overlay dựa vào đây để bắn hạt */
  impacts: number;
  points: { x: number; y: number }[];
}

interface View { run: CinematicRun | null; skip: () => void }
export const useCinematic = create<View>(() => ({ run: null, skip: () => cinematicManager.skip() }));

/** Hàng đợi tuần tự: mỗi cảnh chờ cảnh trước; `cancelAll` bỏ các cảnh chưa chạy. */
export class AnimationQueue {
  private tail: Promise<unknown> = Promise.resolve();
  private epoch = 0;
  enqueue(job: () => Promise<void>): Promise<void> {
    const epoch = this.epoch;
    const next = this.tail.then(() => (epoch === this.epoch ? job() : undefined)).catch(() => undefined) as Promise<void>;
    this.tail = next;
    return next;
  }
  cancelAll() { this.epoch++; }
}

export interface PlayOptions {
  seat: number;
  skillId: string;
  characterId: string | undefined;
  ownerName: string;
  text: string;
  /** hệ số tốc độ của trình phát (tua nhanh, hàng đợi dài) */
  speed: number;
  dice?: CinematicRun['dice'];
  /** nơi hiệu ứng rơi xuống, tính lúc va chạm; trả mảng rỗng nếu không được hiện vị trí (vd bẫy ẩn) */
  points: () => { x: number; y: number }[];
  /** gọi đúng lúc va chạm trong cảnh (hạt, rung camera) */
  onImpact?: () => void;
  /** gọi đúng một lần ngay khi cut-in tắt hẳn (xong hoặc bỏ qua; không có kịch bản thì gọi ngay): hiệu ứng lên quân cờ chạy ở đây */
  onEnd?: (skipped: boolean) => void;
}

/** `?cinslow=N` kéo dài cảnh N lần để chụp ảnh kiểm tra (không dùng khi chơi). */
const SLOW = typeof location === 'undefined' ? 1 : Math.min(8, Math.max(1, Number(new URLSearchParams(location.search).get('cinslow')) || 1));
let runId = 0;
let skipNow: (() => void) | null = null;

class Manager {
  private queue = new AnimationQueue();

  play(o: PlayOptions): Promise<void> {
    cinematicBus.emit({ type: 'SKILL_ACTIVATED', seat: o.seat, skillId: o.skillId });
    return this.queue.enqueue(() => this.run(o));
  }
  skip() { skipNow?.(); }
  /** cut-in đã tắt: báo cho người nghe trên bus và cho `onEnd` của lần chiếu này */
  private ended(o: PlayOptions, skipped: boolean) {
    cinematicBus.emit({ type: 'CINEMATIC_ENDED', seat: o.seat, skillId: o.skillId, skipped });
    try { o.onEnd?.(skipped); } catch { /* lỗi hiệu ứng không được giữ lượt */ }
  }
  reset() { this.queue.cancelAll(); skipNow?.(); useCinematic.setState({ run: null }); }

  private async run(o: PlayOptions): Promise<void> {
    const def = o.characterId ? CINEMATICS[o.characterId] : undefined;
    const { mode: chosen, skillSfx } = useCinematicSettings.getState();
    // cut-in nhân vật luôn chiếu khi dùng kỹ năng: "tối giản" (cũ) được coi như rút gọn
    const mode = chosen === 'minimal' ? 'quick' : chosen;
    const reduced = prefersReducedMotion();
    const impact = (points: { x: number; y: number }[]) => {
      o.onImpact?.();
      cinematicBus.emit({ type: 'SKILL_IMPACT', seat: o.seat, skillId: o.skillId });
      return points;
    };
    // thiếu kịch bản: chỉ hiệu ứng trực tiếp trên bàn cờ
    if (!def) {
      impact([]);
      this.ended(o, false);
      return;
    }
    const quick = mode === 'quick';
    // cảnh dài 3 giây (rút gọn 1,8 giây) bất kể độ dài gốc của kịch bản; tốc độ trận nhanh vẫn rút ngắn theo
    const base = def.timeline.reduce((x, y) => x + y, 0) || 1;
    const scale = (((quick ? 1800 : 3000) / base) * SLOW) / Math.max(1, o.speed);
    const total = def.timeline.reduce((a, b) => a + b, 0) * scale;
    const id = ++runId;
    const run: CinematicRun = {
      id, seat: o.seat, skillId: o.skillId, characterId: o.characterId!, def, ownerName: o.ownerName, skillName: SKILLS[o.skillId]?.name ?? '', text: o.text,
      phase: 0, mode: quick ? 'quick' : 'full', scale, dice: o.dice, impacts: 0, points: [],
    };
    let done = false, impacted = false;
    const finish = (skipped: boolean) => {
      if (done) return;
      done = true; skipNow = null;
      duckMusic(false);
      if (!impacted) { impacted = true; impact([]); }
      useCinematic.setState({ run: null });
      cinematicBus.emit(skipped ? { type: 'CINEMATIC_SKIPPED', seat: o.seat, skillId: o.skillId } : { type: 'CINEMATIC_COMPLETED', seat: o.seat, skillId: o.skillId });
      this.ended(o, skipped);
    };
    await new Promise<void>((resolve) => {
      const timers: ReturnType<typeof setTimeout>[] = [];
      const end = (skipped: boolean) => { timers.forEach(clearTimeout); finish(skipped); resolve(); };
      skipNow = () => end(true);
      // giới hạn cứng: dù gì cũng không giữ lượt quá thời lượng cảnh + dự phòng
      timers.push(setTimeout(() => end(false), total + 400));
      let t = 0;
      const at = (ms: number, fn: () => void) => timers.push(setTimeout(() => { if (!done) fn(); }, ms));
      const [d0, d1, d2, d3] = def.timeline.map((x) => x * scale);
      const aid = audioId(CHARACTERS[o.characterId!]?.name ?? '');
      useCinematic.setState({ run });
      cinematicBus.emit({ type: 'CINEMATIC_STARTED', seat: o.seat, skillId: o.skillId, mode: run.mode });
      CameraEffects.focus(Math.max(200, d0 + d1));
      // tiếng vút khi băng tuyệt chiêu hiện ra: đúng một lần, nhạc nền hạ xuống trong lúc chiếu
      if (useCinematicSettings.getState().skillSfx) sfx.cutin();
      duckMusic(true);
      t += d0;
      at(t, () => { useCinematic.setState((s) => (s.run?.id === id ? { run: { ...s.run, phase: 1 } } : s)); SkillAudio.activation(def.audio, aid); });
      t += d1;
      at(t, () => { useCinematic.setState((s) => (s.run?.id === id ? { run: { ...s.run, phase: 2 } } : s)); SkillAudio.charging(def.audio, d2, aid); SkillAudio.ambience(def.audio, d2 + d3, aid); });
      t += d2;
      at(t, () => {
        impacted = true;
        const points = impact(o.points());
        useCinematic.setState((s) => (s.run?.id === id ? { run: { ...s.run, phase: 3, impacts: s.run.impacts + 1, points } } : s));
        SkillAudio.impact(def.audio, aid);
        CameraEffects.shake(reduced ? 0 : 0.9);
      });
      t += d3;
      at(t, () => useCinematic.setState((s) => (s.run?.id === id ? { run: { ...s.run, phase: 4 } } : s)));
      at(total, () => end(false));
    });
  }
}

export const cinematicManager = new Manager();
export const characterName = (id: string | undefined) => (id ? CHARACTERS[id]?.name ?? '' : '');

// Chỉ môi trường phát triển: cho kiểm thử trực quan gọi cảnh trực tiếp.
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __ccnCinematic?: Manager }).__ccnCinematic = cinematicManager;
