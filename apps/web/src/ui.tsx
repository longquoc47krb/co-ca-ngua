import { useEffect, useState, type ReactNode } from 'react';
import { SEAT_CSS, SEAT_NAME, SEAT_PATTERN } from './three/Board3D';

export function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2>{onClose && <button className="x" onClick={onClose} aria-label="Đóng">×</button>}</div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/** Chấm màu + họa tiết riêng để người mù màu phân biệt */
export function SeatBadge({ seat, size = 22 }: { seat: number; size?: number }) {
  const c = SEAT_CSS[seat];
  const dark = seat === 2 ? '#3a2a00' : '#fff';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label={`${SEAT_NAME[seat]} (${SEAT_PATTERN[seat]})`} className="badge">
      <circle cx="12" cy="12" r="11" fill={c} stroke="rgba(0,0,0,.35)" />
      {seat === 0 && <path d="M6 6 L18 18 M18 6 L6 18" stroke={dark} strokeWidth="2.4" strokeLinecap="round" />}
      {seat === 1 && <g fill={dark}><circle cx="8" cy="9" r="2" /><circle cx="16" cy="9" r="2" /><circle cx="12" cy="16" r="2" /></g>}
      {seat === 2 && <path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" fill={dark} />}
      {seat === 3 && <path d="M5 17C5 9 11 5 19 5c0 8-4 14-12 14M6 18l7-7" stroke={dark} strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

export function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function useCopy() {
  const [done, setDone] = useState(false);
  return [done, async (text: string) => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }
    catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* bỏ qua */ }
      ta.remove();
    }
  }] as const;
}

export const PRESET_LABEL = { 'chuan-viet': 'Chuẩn Việt', nhanh: 'Nhanh' } as const;
export const PRESET_HELP = {
  'chuan-viet': 'Ra quân bằng 6, có luật chặn, lên chuồng đúng bậc, 20 giây/lượt',
  nhanh: 'Ra quân bằng 1 hoặc 6, không luật chặn, 15 giây/lượt, tối đa 15 phút',
} as const;
