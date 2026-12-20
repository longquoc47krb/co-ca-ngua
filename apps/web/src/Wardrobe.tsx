import { useState } from 'react';
import { findOutfit, formatOutfit, outfitColorId, parseOutfit, type OutfitParts } from '@ccn/engine';
import { HorseArt } from './HorseArt';
import { THEME } from './theme';
import { Art, Glyph, Modal } from './ui';

const TABS = [
  { key: 'mane', label: 'Kiểu ngựa', icon: 'horse_type' },
  { key: 'coat', label: 'Màu lông', icon: 'fur_color' },
  { key: 'color', label: 'Màu áo', icon: 'outfit_color' },
  { key: 'style', label: 'Kiểu áo', icon: 'outfit_style' },
] as const;

/** Tủ đồ ngựa: bốn lựa chọn, xem trước rồi xác nhận; đóng thì không đổi gì. */
export function Wardrobe({ title, seat, value, taken = [], onConfirm, onClose }: { title: string; seat: number; value: string; taken?: (string | undefined)[]; onConfirm: (id: string) => void; onClose: () => void }) {
  const [picked, setPicked] = useState(() => findOutfit(THEME, value)?.id ?? '');
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('mane');
  const takenColors = taken.map(outfitColorId);
  // chưa chọn gì thì các tab khác xuất phát từ màu của ghế, hoặc màu đầu tiên còn trống
  const colors = [THEME.seats[seat].coat, ...THEME.outfits.map((o) => o.id)];
  const free = colors.find((c) => !takenColors.includes(c)) ?? colors[0];
  const parts = parseOutfit(THEME, picked) ?? parseOutfit(THEME, free)!;
  const variant = (part: Partial<OutfitParts>) => formatOutfit({ ...parts, ...part });
  const w = THEME.wardrobe;
  const list: { id: string; name: string; color?: string }[] = { mane: w.manes, coat: w.coats, color: THEME.outfits, style: w.styles }[tab];
  const color = findOutfit(THEME, picked)?.name;
  // kiểu áo có màu gợi ý thì đổi sang màu đó luôn, trừ khi người khác đã lấy
  const choose = (id: string) => {
    const suggest = tab === 'style' ? w.styles.find((s) => s.id === id)?.suggest : undefined;
    return variant({ [tab]: id, ...(suggest && !takenColors.includes(suggest) ? { color: suggest } : {}) });
  };
  return (
    <Modal title="Tủ đồ ngựa" onClose={onClose} className="sheet">
      <p className="muted center-text">{title}</p>
      <div className="preview"><HorseArt seat={seat} value={picked} size={384} /></div>
      <p className="name-pill">{color ? `Áo ${color.toLowerCase()}` : 'Mặc định'}</p>
      <div className="wardrobe-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
            <Art from={THEME.assets.wardrobeTabs} frame={t.icon} />
            <small>{t.label}</small>
          </button>
        ))}
      </div>
      {tab === 'color' && parts.style === 'none' && <p className="muted center-text">Không mặc áo: màu này vẫn là màu vòng ghế và huy hiệu của bạn.</p>}
      <div className="coat-grid" role="radiogroup" aria-label={`${TABS.find((t) => t.key === tab)!.label} · ${title}`}>
        {list.map((o) => {
          const used = tab === 'color' && takenColors.includes(o.id);
          const on = picked !== '' && parts[tab] === o.id;
          return (
            <button key={o.id} type="button" role="radio" aria-checked={on} aria-label={o.name} title={used ? `${o.name}: người khác đã chọn` : o.name}
              className="coat" disabled={used} onClick={() => setPicked(choose(o.id))}>
              <HorseArt seat={seat} value={choose(o.id)} />
              {o.color && <span className="dot" style={{ background: o.color }} />}
              <small>{o.name}</small>
              {on && <span className="tick"><Glyph name="check" /></span>}
              {used && <span className="used">Đã có người mặc</span>}
            </button>
          );
        })}
      </div>
      {picked !== '' && <button type="button" className="btn ghost" onClick={() => setPicked('')}>Dùng ngựa mặc định</button>}
      <button className="btn primary big sticky-foot" onClick={() => { onConfirm(picked); onClose(); }}>Chọn ngựa này</button>
    </Modal>
  );
}
