import { useEffect, useState, type ReactNode } from 'react';
import { atlasCss } from '@ccn/assets';
import { useAtlas, type Atlas } from './assets';
import { SEAT_CSS, SEAT_NAME, SEAT_PATTERN, THEME } from './theme';

export function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2>{onClose && <button className="x" onClick={onClose} aria-label="Đóng"><Icon name="close" fallback="×" /></button>}</div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/** Một khung atlas đơn sắc, tô bằng màu chữ hiện tại (hoặc color). */
function AtlasMask({ sheet, frame, size, color }: { sheet: Atlas; frame: string; size: string | number; color?: string }) {
  const css = atlasCss(sheet.frames[frame], sheet);
  const image = `url(${sheet.url})`;
  return (
    <span className="atlas-mask" aria-hidden style={{
      width: size, height: size, backgroundColor: color ?? 'currentColor',
      maskImage: image, WebkitMaskImage: image, maskSize: css.size, WebkitMaskSize: css.size, maskPosition: css.position, WebkitMaskPosition: css.position,
    }} />
  );
}

export function Icon({ name, fallback, from = THEME.assets.icons }: { name: string; fallback: string; from?: string }) {
  const sheet = useAtlas(from);
  return sheet?.frames[name] ? <AtlasMask sheet={sheet} frame={name} size="1.25em" /> : <span aria-hidden>{fallback}</span>;
}

/** Chấm màu + họa tiết riêng để người mù màu phân biệt */
export function SeatBadge({ seat, size = 22 }: { seat: number; size?: number }) {
  const c = SEAT_CSS[seat];
  const { patternInk: dark, emblem } = THEME.seats[seat];
  const emblems = useAtlas(THEME.assets.emblems);
  if (emblems?.frames[emblem]) {
    return (
      <span className="badge emblem" role="img" aria-label={`${SEAT_NAME[seat]} (${SEAT_PATTERN[seat]})`} style={{ width: size, height: size, background: c }}>
        <AtlasMask sheet={emblems} frame={emblem} size={size * 0.68} color={dark} />
      </span>
    );
  }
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
