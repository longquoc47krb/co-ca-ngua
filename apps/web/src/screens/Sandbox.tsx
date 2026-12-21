// Chế độ thử nghiệm (chỉ chơi offline): bảng chỉnh trạng thái trận để tự kiểm thử kỹ năng và vật phẩm.
import { useState } from 'react';
import { ENERGY, ITEMS, ITEM_CONFIG, energyCap, itemEnergyCost, type Seat } from '@ccn/engine';
import { sandboxEdit } from '../local';
import { mySeatOf, useGame } from '../store';
import { ItemIcon, Modal } from '../ui';

const LEVEL_CAPTURES = [0, ...ENERGY.levels.captures];
const GROUPS: { key: string; label: string }[] = [
  { key: 'attack', label: 'Tấn công' }, { key: 'defense', label: 'Phòng thủ' }, { key: 'mobility', label: 'Di chuyển' },
  { key: 'control', label: 'Khống chế' }, { key: 'utility', label: 'Tiện ích' }, { key: 'special', label: 'Đặc biệt' },
];
const ALL_ITEMS = Object.values(ITEMS).sort((a, b) => a.name.localeCompare(b.name, 'vi'));

function ItemPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const cur = ALL_ITEMS.find((i) => i.id === value);
  return (
    <div className="sbx-pick">
      <button type="button" className="btn sbx-cur" aria-haspopup="listbox" aria-expanded={open} aria-label="Chọn vật phẩm" onClick={() => setOpen((o) => !o)}>
        {cur && <span className="sbx-ico"><ItemIcon item={cur} /></span>}
        <span>{cur ? `${cur.name} · ${itemEnergyCost(cur)} NL` : 'Chọn vật phẩm'}</span> <span aria-hidden>▾</span>
      </button>
      {open && (
        <div className="sbx-list" role="listbox" aria-label="Danh sách vật phẩm">
          {GROUPS.map((g) => {
            const list = ALL_ITEMS.filter((i) => i.category === g.key);
            if (!list.length) return null;
            return (
              <div key={g.key} role="group" aria-label={g.label}>
                <div className="sbx-group">{g.label} ({list.length})</div>
                {list.map((i) => (
                  <button key={i.id} type="button" role="option" aria-selected={i.id === value} className={`sbx-opt${i.id === value ? ' on' : ''}`} onClick={() => { onChange(i.id); setOpen(false); }}>
                    <span className="sbx-ico"><ItemIcon item={i} /></span>
                    <span className="sbx-name">{i.name}</span><span className="muted">{itemEnergyCost(i)} NL</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SandboxPanel({ onClose }: { onClose: () => void }) {
  const match = useGame((s) => s.match)!;
  const turn = useGame((s) => s.turn);
  const me = useGame((s) => mySeatOf(s));
  const [item, setItem] = useState(ALL_ITEMS[0]?.id ?? '');
  const seat = (me ?? 0) as Seat;
  const diceCount = match.ruleConfig.dice === 2 ? 2 : 1;
  const [dieVals, setDieVals] = useState([6, 6]);
  const rivals = match.seats.map((s) => s.seat).filter((x) => x !== seat);
  const bag = turn?.items ?? [];
  const full = bag.length >= ITEM_CONFIG.inventory.maxSlots;
  const edit = (fn: (s: Parameters<Parameters<typeof sandboxEdit>[0]>[0]) => void) => sandboxEdit(fn);
  const btn = (label: string, run: () => void, disabled = false) => <button type="button" className="btn" disabled={disabled} onClick={run}>{label}</button>;
  const pickItem = ALL_ITEMS.find((i) => i.id === item);

  return (
    <Modal title="Chế độ thử nghiệm" onClose={onClose} wide>
      <p className="hint">Chỉ có khi chơi offline. Thay đổi áp dụng ngay cho ghế của bạn (và đối thủ nếu chọn). Mở hoặc đóng bằng nút tia sét, hoặc phím F2.</p>
      <fieldset className="sbx">
        <legend>Năng lượng</legend>
        <div className="row wrap">
          {btn('Đầy', () => edit((s) => { s.energy[seat] = energyCap(s, seat); }))}
          {btn('+25', () => edit((s) => { s.energy[seat] = Math.min(energyCap(s, seat), (s.energy[seat] ?? 0) + 25); }))}
          {btn('Về 0', () => edit((s) => { s.energy[seat] = 0; }))}
          <span className="muted">Hiện có {turn?.energy[seat] ?? 0} / {ENERGY.max + (turn?.levels?.[seat] ?? 0) * ENERGY.levels.capPerLevel}</span>
        </div>
      </fieldset>
      <fieldset className="sbx">
        <legend>Kỹ năng và cấp độ</legend>
        <div className="row wrap">
          {btn('Xóa hồi chiêu', () => edit((s) => { s.cooldowns[seat] = 0; }))}
          {LEVEL_CAPTURES.map((n, lv) => btn(`Cấp ${lv}`, () => edit((s) => { s.stats[seat].captures = n; if (s.energy[seat] > energyCap(s, seat)) s.energy[seat] = energyCap(s, seat); })))}
        </div>
      </fieldset>
      <fieldset className="sbx">
        <legend>Xúc xắc ({diceCount} viên)</legend>
        <div className="row wrap">
          {Array.from({ length: diceCount }, (_, d) => (
            <span key={d} className="row">
              {[1, 2, 3, 4, 5, 6].map((v) => (
                <button key={v} type="button" className={`btn sbx-die${dieVals[d] === v ? ' on' : ''}`} aria-label={`Viên ${d + 1} ra ${v}`} onClick={() => setDieVals((a) => a.map((x, i) => (i === d ? v : x)))}>{v}</button>
              ))}
            </span>
          ))}
        </div>
        <div className="row wrap">
          {btn('Ép lần tung tới', () => edit((s) => { s.forcedDice = { seat, values: dieVals.slice(0, diceCount), sticky: false }; }))}
          {btn('Giữ cố định', () => edit((s) => { s.forcedDice = { seat, values: dieVals.slice(0, diceCount), sticky: true }; }))}
          {btn('Bỏ ép (ngẫu nhiên)', () => edit((s) => { s.forcedDice = null; }))}
        </div>
      </fieldset>
      <fieldset className="sbx">
        <legend>Túi vật phẩm ({bag.length}/{ITEM_CONFIG.inventory.maxSlots})</legend>
        <div className="row wrap">
          <ItemPicker value={item} onChange={setItem} />
          {btn('Thêm vào túi', () => edit((s) => { if (s.inventory[seat].length < ITEM_CONFIG.inventory.maxSlots) s.inventory[seat].push(item); }), full)}
          {btn('Xóa túi', () => edit((s) => { s.inventory[seat] = []; }), bag.length === 0)}
        </div>
        {pickItem && <p className="muted">{pickItem.description}</p>}
      </fieldset>
      <fieldset className="sbx">
        <legend>Đối thủ ({rivals.length})</legend>
        <div className="row wrap">
          {btn('Nạp túi (3 vật phẩm ngẫu nhiên)', () => edit((s) => { for (const r of rivals) { s.inventory[r] = []; for (let i = 0; i < 3; i++) s.inventory[r].push(ALL_ITEMS[Math.floor(Math.random() * ALL_ITEMS.length)].id); } }))}
          {btn('Nạp đầy năng lượng', () => edit((s) => { for (const r of rivals) s.energy[r] = energyCap(s, r); }))}
          {btn('Xóa hồi chiêu', () => edit((s) => { for (const r of rivals) s.cooldowns[r] = 0; }))}
        </div>
      </fieldset>
      <button className="btn primary" onClick={onClose}>Đóng</button>
    </Modal>
  );
}
