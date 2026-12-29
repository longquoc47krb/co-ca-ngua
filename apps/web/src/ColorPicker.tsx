import { useMemo, useState } from 'react';
import { BOARD_SURFACES, PRESET_COLORS, TEAMS, colorWarnings, normalizeHex, seatLooks, symbolOfSeat, teamIdentityOf } from '@ccn/engine';
import { useChosenIdentities } from './team/art';
import { HorseArt } from './HorseArt';
import { Looks } from './looks';
import { THEME } from './theme';
import { Modal } from './ui';

const FAV_KEY = 'ccn.colors.v1';
const loadFavs = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]'); return Array.isArray(v) ? v.map(normalizeHex).filter((c): c is string => !!c).slice(0, 8) : []; } catch { return []; }
};
const saveFavs = (list: string[]) => { try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch { /* đầy bộ nhớ: bỏ qua */ } };
export const SYMBOL_GLYPH: Record<string, string> = { circle: '●', triangle: '▲', square: '■', star: '★' };

/**
 * Chọn màu quân cá nhân. Chỉ cảnh báo, không cấm: trùng màu người khác hay màu phe vẫn dùng được
 * vì quân luôn có ký hiệu cá nhân và viền phe; đội không bao giờ suy ra từ màu này.
 */
export function ColorPicker({ title, seat, value, others, teams, onConfirm, onClose }: {
  title: string; seat: number; value?: string; others: { seat: number; color: string; name?: string }[]; teams: boolean;
  onConfirm: (color: string | null) => void; onClose: () => void;
}) {
  const [color, setColor] = useState<string | null>(normalizeHex(value) ?? null);
  const [text, setText] = useState(normalizeHex(value) ?? '');
  const [favs, setFavs] = useState(loadFavs);
  const hex = normalizeHex(text);
  const chosen = useChosenIdentities();
  const warns = useMemo(() => (color ? colorWarnings(color, others, [teamIdentityOf(0, chosen), teamIdentityOf(1, chosen)]) : []), [color, others, chosen]);
  const look = useMemo(() => seatLooks(THEME, [{ seat, color: color ?? undefined }]), [seat, color]);
  const pick = (c: string | null) => { setColor(c); setText(c ?? ''); };
  const typed = (v: string) => { setText(v); const n = normalizeHex(v); if (n) setColor(n); };
  const team = teams ? TEAMS[teamIdentityOf(seat % 2, chosen)] : null;
  const isFav = !!color && favs.includes(color);
  const toggleFav = () => {
    if (!color) return;
    const next = isFav ? favs.filter((f) => f !== color) : [color, ...favs].slice(0, 8);
    setFavs(next); saveFavs(next);
  };
  return (
    <Modal title="Màu quân" onClose={onClose} className="sheet color-picker">
      <p className="muted center-text">{title}</p>
      <Looks.Provider value={look}>
        <div className="cp-preview">
          <div className="cp-piece" style={team ? { ['--team' as string]: team.color } : undefined}>
            <HorseArt seat={seat} value="" size={160} />
            {team && <span className="cp-team" title={team.name}>{team.name}</span>}
            <span className="cp-symbol" aria-label="Ký hiệu cá nhân">{SYMBOL_GLYPH[symbolOfSeat(seat)]}</span>
          </div>
          <div className="cp-strip" aria-hidden>
            <i className="cp-base" style={{ background: color ?? look[seat].color }} />
            <i className="cp-surface" style={{ background: BOARD_SURFACES[0] }}><b style={{ background: color ?? look[seat].color }} /></i>
            <i className="cp-surface" style={{ background: BOARD_SURFACES[1] }}><b style={{ background: color ?? look[seat].color }} /></i>
          </div>
          <small className="muted">Đế quân · ô sáng · cỏ</small>
        </div>
      </Looks.Provider>
      <div className="cp-swatches" role="listbox" aria-label="Bảng màu">
        {PRESET_COLORS.map((c) => (
          <button key={c} type="button" role="option" aria-selected={color === c.toLowerCase()} aria-label={c} className={`swatch ${color === c.toLowerCase() ? 'on' : ''}`} style={{ background: c }} onClick={() => pick(c.toLowerCase())} />
        ))}
      </div>
      {favs.length > 0 && (
        <div className="cp-swatches fav" aria-label="Màu yêu thích">
          {favs.map((c) => <button key={c} type="button" aria-label={`Màu yêu thích ${c}`} className={`swatch ${color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => pick(c)} />)}
        </div>
      )}
      <div className="cp-custom row">
        <input type="color" aria-label="Chọn màu tùy ý" value={color ?? look[seat].color} onChange={(e) => pick(e.target.value.toLowerCase())} />
        <input className="cp-hex" aria-label="Mã màu HEX" inputMode="text" maxLength={7} placeholder="#rrggbb" value={text} onChange={(e) => typed(e.target.value)} aria-invalid={text !== '' && !hex} />
        <button type="button" className="btn small" disabled={!color} aria-pressed={isFav} onClick={toggleFav}>{isFav ? '★ Đã lưu' : '☆ Lưu màu'}</button>
      </div>
      {text !== '' && !hex && <p className="cp-warn" role="alert">Mã màu chưa đúng, ví dụ #38bdf8.</p>}
      {warns.map((w, i) => <p key={i} className={`cp-warn ${w.kind}`} role="status">⚠ {w.message}</p>)}
      <div className="row cp-actions">
        <button type="button" className="btn" onClick={() => pick(null)}>Màu mặc định</button>
        <button type="button" className="btn primary" disabled={text !== '' && !hex} onClick={() => { onConfirm(color); onClose(); }}>Chọn</button>
      </div>
    </Modal>
  );
}
