import { useEffect, useState } from 'react';
import { BARE_SUFFIX, findOutfit, isBareOutfit, outfitColorId } from '@ccn/engine';
import { assets, assetsReady } from './assets';
import { HorseArt } from './HorseArt';
import { useLooks } from './looks';
import { THEME } from './theme';
import { Glyph, Modal } from './ui';

/** Tủ đồ ngựa: xem trước, chọn rồi xác nhận; đóng thì không đổi gì. */
export function Wardrobe({ title, seat, value, taken = [], onConfirm, onClose }: { title: string; seat: number; value: string; taken?: (string | undefined)[]; onConfirm: (id: string) => void; onClose: () => void }) {
  const look = useLooks()[seat];
  // bước 1: chọn màu; bước 2: mặc hay không mặc áo khoác
  const [color, setColor] = useState(outfitColorId(value) ?? '');
  const [bare, setBare] = useState(isBareOutfit(value));
  const picked = color ? color + (bare ? BARE_SUFFIX : '') : '';
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { void assetsReady().then(() => setLoaded(true)); }, []);
  const name = findOutfit(THEME, picked)?.name ?? 'Mặc định';
  const options = [{ id: '', name: 'Mặc định' }, ...THEME.outfits];
  const takenColors = taken.map(outfitColorId);
  return (
    <Modal title="Tủ đồ ngựa" onClose={onClose} className="sheet">
      <p className="muted center-text">{title}</p>
      <div className="preview"><HorseArt seat={seat} value={picked} size={384} /></div>
      <p className="name-pill">{name}</p>
      <p className="muted center-text">1. Chọn màu</p>
      <div className="coat-grid" role="radiogroup" aria-label={`Màu ngựa · ${title}`}>
        {options.map((o) => {
          const outfit = findOutfit(THEME, o.id);
          const used = o.id !== '' && takenColors.includes(o.id);
          const missing = !!outfit && (!loaded || !assets.get(outfit.asset));
          return (
            <button key={o.id} type="button" role="radio" aria-checked={color === o.id} aria-label={o.name} title={used ? `${o.name}: người khác đã chọn` : o.name}
              className="coat" disabled={used || missing} onClick={() => setColor(o.id)}>
              <HorseArt seat={seat} value={o.id} />
              <span className="dot" style={{ background: outfit?.color ?? (value ? THEME.seats[seat].color : look.color) }} />
              {color === o.id && <span className="tick"><Glyph name="check" /></span>}
              {used && <span className="used">Đã có người mặc</span>}
            </button>
          );
        })}
      </div>
      {color !== '' && (
        <>
          <p className="muted center-text">2. Chọn kiểu</p>
          <div className="coat-grid style-grid" role="radiogroup" aria-label="Kiểu ngựa">
            {[{ bare: false, label: 'Mặc áo khoác' }, { bare: true, label: 'Không mặc áo khoác' }].map((o) => (
              <button key={o.label} type="button" role="radio" aria-checked={bare === o.bare} aria-label={o.label} className="coat" onClick={() => setBare(o.bare)}>
                <HorseArt seat={seat} value={color + (o.bare ? BARE_SUFFIX : '')} />
                <small>{o.label}</small>
                {bare === o.bare && <span className="tick"><Glyph name="check" /></span>}
              </button>
            ))}
          </div>
        </>
      )}
      <button className="btn primary big sticky-foot" onClick={() => { onConfirm(picked); onClose(); }}>Chọn ngựa này</button>
    </Modal>
  );
}
