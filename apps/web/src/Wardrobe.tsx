import { useEffect, useState } from 'react';
import { findOutfit } from '@ccn/engine';
import { assets, assetsReady } from './assets';
import { HorseArt } from './HorseArt';
import { useLooks } from './looks';
import { THEME } from './theme';
import { Glyph, Modal } from './ui';

/** Tủ đồ ngựa: xem trước, chọn rồi xác nhận; đóng thì không đổi gì. */
export function Wardrobe({ title, seat, value, taken = [], onConfirm, onClose }: { title: string; seat: number; value: string; taken?: (string | undefined)[]; onConfirm: (id: string) => void; onClose: () => void }) {
  const look = useLooks()[seat];
  const [picked, setPicked] = useState(value);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { void assetsReady().then(() => setLoaded(true)); }, []);
  const name = findOutfit(THEME, picked)?.name ?? 'Mặc định';
  const options = [{ id: '', name: 'Mặc định' }, ...THEME.outfits];
  return (
    <Modal title="Tủ đồ ngựa" onClose={onClose} className="sheet">
      <p className="muted center-text">{title}</p>
      <div className="preview"><HorseArt seat={seat} value={picked} size={384} /></div>
      <p className="name-pill">{name}</p>
      <div className="coat-grid" role="radiogroup" aria-label={`Màu áo · ${title}`}>
        {options.map((o) => {
          const outfit = findOutfit(THEME, o.id);
          const used = o.id !== '' && taken.includes(o.id);
          const missing = !!outfit && (!loaded || !assets.get(outfit.asset));
          return (
            <button key={o.id} type="button" role="radio" aria-checked={picked === o.id} aria-label={o.name} title={used ? `${o.name}: người khác đã chọn` : o.name}
              className="coat" disabled={used || missing} onClick={() => setPicked(o.id)}>
              <HorseArt seat={seat} value={o.id} />
              <span className="dot" style={{ background: outfit?.color ?? (value ? THEME.seats[seat].color : look.color) }} />
              {picked === o.id && <span className="tick"><Glyph name="check" /></span>}
              {used && <span className="used">Đã có người mặc</span>}
            </button>
          );
        })}
      </div>
      <button className="btn primary big sticky-foot" onClick={() => { onConfirm(picked); onClose(); }}>Mặc áo này</button>
    </Modal>
  );
}
