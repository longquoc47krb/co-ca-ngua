// Bus sự kiện của hệ thống cinematic: tách trạng thái chơi khỏi phần trình diễn.
export type CinematicEvent =
  | { type: 'SKILL_ACTIVATED'; seat: number; skillId: string }
  | { type: 'CINEMATIC_STARTED'; seat: number; skillId: string; mode: 'full' | 'quick' }
  | { type: 'SKILL_IMPACT'; seat: number; skillId: string }
  | { type: 'CINEMATIC_COMPLETED'; seat: number; skillId: string }
  | { type: 'CINEMATIC_SKIPPED'; seat: number; skillId: string }
  /** cut-in đã tắt hẳn (xong hoặc bỏ qua, kể cả khi không có kịch bản): hiệu ứng lên quân cờ bắt đầu từ đây */
  | { type: 'CINEMATIC_ENDED'; seat: number; skillId: string; skipped: boolean }
  | { type: 'STATUS_EFFECT_APPLIED'; pieceId: number; status: string };

type Handler = (e: CinematicEvent) => void;
const handlers = new Set<Handler>();
export const cinematicBus = {
  on(h: Handler): () => void { handlers.add(h); return () => handlers.delete(h); },
  emit(e: CinematicEvent) { for (const h of [...handlers]) { try { h(e); } catch { /* người nghe lỗi không được làm hỏng lượt chơi */ } } },
};
