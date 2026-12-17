import { useEffect, useState, type ReactNode } from 'react';
import { atlasCss } from '@ccn/assets';
import { CHARACTERS } from '@ccn/engine';
import { useAtlas, useImage, type Atlas } from './assets';
import { useLooks } from './looks';
import { SEAT_PATTERN, THEME } from './theme';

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
/** Biểu cảm gửi trong phòng: hình màu từ atlas, chưa có asset thì hiện chữ. */
export const EMOTES = [
  ['laugh', 'Cười'], ['joy', 'Cười ra nước mắt'], ['cool', 'Ngầu'], ['angry', 'Giận'],
  ['cry', 'Khóc'], ['thumbs_up', 'Hay'], ['fire', 'Cháy'], ['horse', 'Ngựa'],
] as const;
export function Emote({ id }: { id: number }) {
  const sheet = useAtlas(THEME.assets.emotes);
  const [frame, label] = EMOTES[id];
  if (!sheet?.frames[frame]) return <span>{label}</span>;
  const css = atlasCss(sheet.frames[frame], sheet);
  return <span className="emote-img" role="img" aria-label={label} style={{ backgroundImage: `url(${sheet.url})`, backgroundSize: css.size, backgroundPosition: css.position }} />;
}

/** Chân dung nhân vật; chưa có asset thì là vòng màu nguyên tố với chữ cái đầu. */
export function Portrait({ id, size = 36 }: { id: string; size?: number }) {
  const character = CHARACTERS[id];
  const url = useImage(character.assets.portrait);
  return url
    ? <img className="portrait" src={url} alt="" width={size} height={size} />
    : <span className="portrait" aria-hidden style={{ width: size, height: size, background: character.color, fontSize: size * 0.5 }}>{character.name[0]}</span>;
}

export function SeatBadge({ seat, size = 22 }: { seat: number; size?: number }) {
  const { color: c, ink: dark, name } = useLooks()[seat];
  const { emblem } = THEME.seats[seat];
  const emblems = useAtlas(THEME.assets.emblems);
  if (emblems?.frames[emblem]) {
    return (
      <span className="badge emblem" role="img" aria-label={`${name} (${SEAT_PATTERN[seat]})`} style={{ width: size, height: size, background: c }}>
        <AtlasMask sheet={emblems} frame={emblem} size={size * 0.68} color={dark} />
      </span>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label={`${name} (${SEAT_PATTERN[seat]})`} className="badge">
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
export const DICE_LABEL = { 1: '1 xúc xắc', 2: '2 xúc xắc' } as const;
export const PRESET_HELP = {
  'chuan-viet': {
    1: 'Ra quân bằng 1 hoặc 6 (được thêm lượt), không cản, hai quân mình đứng chung thì không bị đá, lên chuồng đúng bậc, đá quân được tung tiếp, 20 giây/lượt',
    2: 'Đi từng viên hoặc cộng tổng, ra quân bằng đôi hoặc 1-6, ra đôi được thêm lượt, lên chuồng bằng tổng, bàn 56 ô, đá quân được tung tiếp, 20 giây/lượt',
  },
  nhanh: {
    1: 'Ra quân bằng 1 hoặc 6, tung 6 được thêm lượt, mỗi ô một quân, đá quân được tung tiếp, 15 giây/lượt, tối đa 15 phút',
    2: 'Đi từng viên hoặc cộng tổng, ra quân bằng đôi hoặc 1-6, ra đôi được thêm lượt, bàn 56 ô, đá quân được tung tiếp, 15 giây/lượt, tối đa 15 phút',
  },
} as const;

export function DiceSelect({ value, onChange, disabled }: { value: 1 | 2; onChange: (dice: 1 | 2) => void; disabled?: boolean }) {
  return (
    <label>Xúc xắc
      <select disabled={disabled} value={value} onChange={(e) => onChange(Number(e.target.value) as 1 | 2)}>
        <option value={1}>{DICE_LABEL[1]}</option>
        <option value={2}>{DICE_LABEL[2]}</option>
      </select>
    </label>
  );
}
