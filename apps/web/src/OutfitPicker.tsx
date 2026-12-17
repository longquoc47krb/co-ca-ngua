import { useEffect, useState } from 'react';
import { findOutfit } from '@ccn/engine';
import { assets, assetsReady } from './assets';
import { piecePreview } from './pieceArt';
import { useLooks } from './looks';
import { THEME } from './theme';

function Option({ label, asset, color, ready, taken, checked, onPick }: { label: string; asset: string; color: string; ready: boolean; taken?: boolean; checked: boolean; onPick: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setUrl(null);
    void piecePreview(asset, color).then((v) => live && setUrl(v));
    return () => { live = false; };
  }, [asset, color, ready]);
  return (
    <button type="button" role="radio" aria-checked={checked} aria-label={label} className="outfit" disabled={!ready || taken} title={taken ? `${label}: người khác đã chọn` : ready ? label : `${label}: chưa có hình`} onClick={onPick}>
      {url ? <img src={url} alt="" /> : <span className="swatch" style={{ background: color }} />}
      <span>{label}</span>
    </button>
  );
}

/** Chọn áo khoác cho ngựa cơ bản. Chỉ bật áo đã có asset; ảnh chỉ tải khi mở mục này. */
export function OutfitPicker({ title, seat, value, taken = [], onChange }: { title: string; seat: number; value: string; taken?: (string | undefined)[]; onChange: (id: string) => void }) {
  const look = useLooks()[seat];
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { void assetsReady().then(() => setLoaded(true)); }, []);
  return (
    <details className="outfits" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Áo khoác · {title}: <b>{findOutfit(THEME, value)?.name ?? 'Mặc định'}</b></summary>
      {open && (
        <div className="outfit-grid" role="radiogroup" aria-label={`Áo khoác · ${title}`}>
          <Option label="Mặc định" asset={THEME.assets.piece} color={value ? THEME.seats[seat].color : look.color} ready checked={!value} onPick={() => onChange('')} />
          {THEME.outfits.map((o) => (
            <Option key={o.id} label={o.name} asset={o.asset} color={o.color} ready={loaded && !!assets.get(o.asset)} taken={taken.includes(o.id)} checked={value === o.id} onPick={() => onChange(o.id)} />
          ))}
        </div>
      )}
    </details>
  );
}
