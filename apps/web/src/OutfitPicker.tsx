import { useEffect, useState } from 'react';
import { findOutfit } from '@ccn/engine';
import { assets, assetsReady } from './assets';
import { useLooks } from './looks';
import { piecePreview } from './pieceArt';
import { THEME } from './theme';

/** Chọn màu áo cho ngựa: hàng ô màu luôn hiện, kèm hình con ngựa đang chọn (chỉ tải một ảnh; `compact` thì chỉ là một ô chọn). */
export function OutfitPicker({ title, seat, value, taken = [], compact, onChange }: { title: string; seat: number; value: string; taken?: (string | undefined)[]; compact?: boolean; onChange: (id: string) => void }) {
  const look = useLooks()[seat];
  const [loaded, setLoaded] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { void assetsReady().then(() => setLoaded(true)); }, []);
  const outfit = findOutfit(THEME, value);
  const asset = outfit?.asset ?? THEME.assets.piece;
  const color = outfit?.color ?? look.color;
  useEffect(() => {
    if (compact) return;
    let live = true;
    void piecePreview(asset, color).then((v) => live && setUrl(v));
    return () => { live = false; };
  }, [asset, color, loaded, compact]);
  const name = outfit?.name ?? 'Mặc định';
  // máy: một ô chọn gọn để không đẩy nút chơi khỏi màn hình
  if (compact) {
    return (
      <label className="bot-color">
        <span><i style={{ background: color }} />{title}</span>
        <select aria-label={`Màu áo · ${title}`} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Mặc định</option>
          {THEME.outfits.map((o) => <option key={o.id} value={o.id} disabled={!loaded || !assets.get(o.asset) || taken.includes(o.id)}>{o.name}</option>)}
        </select>
      </label>
    );
  }
  return (
    <div className="outfits">
      <div className="outfit-head">
        {url ? <img src={url} alt="" /> : <span className="swatch" style={{ background: color }} />}
        <span>Màu áo · {title}: <b>{name}</b></span>
      </div>
      <div className="outfit-grid" role="radiogroup" aria-label={`Màu áo · ${title}`}>
        <Swatch label="Mặc định" color={value ? THEME.seats[seat].color : look.color} checked={!value} onPick={() => onChange('')} mark="↺" />
        {THEME.outfits.map((o) => (
          <Swatch key={o.id} label={o.name} color={o.color} checked={value === o.id}
            disabled={!loaded || !assets.get(o.asset) || taken.includes(o.id)}
            hint={taken.includes(o.id) ? 'người khác đã chọn' : undefined} onPick={() => onChange(o.id)} />
        ))}
      </div>
    </div>
  );
}

function Swatch({ label, color, checked, disabled, hint, mark, onPick }: { label: string; color: string; checked: boolean; disabled?: boolean; hint?: string; mark?: string; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={checked} aria-label={label} className="outfit" disabled={disabled}
      title={hint ? `${label}: ${hint}` : label} style={{ background: color }} onClick={onPick}>{checked ? '✓' : mark}</button>
  );
}
