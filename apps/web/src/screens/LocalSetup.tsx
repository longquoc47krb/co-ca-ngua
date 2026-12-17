import { useState } from 'react';
import { CHARACTERS, ITEMS, SKILLS, type RulePreset, type Seat } from '@ccn/engine';
import { startLocal, type LocalPlayer } from '../local';
import { useGame } from '../store';
import { SEAT_NAME } from '../theme';
import { PRESET_HELP, PRESET_LABEL, SeatBadge } from '../ui';

type Choice = LocalPlayer | 'none';
const LABEL: Record<Choice, string> = { human: 'Người chơi', easy: 'Máy Dễ', medium: 'Máy Vừa', hard: 'Máy Khó', none: 'Để trống' };
const SEATS: Seat[] = [0, 1, 2, 3];
// trận offline không có đồng hồ lượt
const HELP = {
  'chuan-viet': PRESET_HELP['chuan-viet'].replace(', 20 giây/lượt', ''),
  nhanh: PRESET_HELP.nhanh.replace(', 15 giây/lượt', ''),
};

export function LocalSetup() {
  const profile = useGame((s) => s.profile);
  const [choices, setChoices] = useState<Choice[]>(['human', 'medium', 'medium', 'medium']);
  const [preset, setPreset] = useState<RulePreset>('chuan-viet');
  const [stopOnFirstWinner, setStop] = useState(false);
  const [skills, setSkills] = useState(true);
  const [items, setItems] = useState(true);
  const [characters, setCharacters] = useState(() => SEATS.map((seat) => Object.keys(CHARACTERS)[seat]));
  const humans = choices.filter((c) => c === 'human').length;
  const players = choices.filter((c) => c !== 'none').length;
  const problem = players < 2 ? 'Cần ít nhất 2 ghế có người chơi' : humans === 0 ? 'Cần ít nhất 1 người chơi' : null;

  const start = () => {
    let n = 0;
    startLocal({
      preset, stopOnFirstWinner, items,
      players: SEATS.flatMap((seat) => {
        const player = choices[seat];
        if (player === 'none') return [];
        const name = player !== 'human' ? `${LABEL[player]} (${SEAT_NAME[seat]})`
          : humans > 1 ? `Người chơi ${++n}` : profile?.displayName ?? 'Bạn';
        return [{ seat, player, name, character: skills ? characters[seat] : undefined }];
      }),
    });
  };

  return (
    <div className="page narrow">
      <header className="topbar">
        <b>Chơi trên máy này</b>
        <button className="btn" onClick={() => useGame.getState().set({ localSetup: false })}>Quay lại</button>
      </header>
      <section className="card">
        <p className="hint">Không cần mạng. Chọn nhiều ghế "Người chơi" để chuyền tay nhau trên cùng một máy.</p>
        <label className="check"><input type="checkbox" checked={skills} onChange={(e) => setSkills(e.target.checked)} /> Nhân vật & kỹ năng</label>
        <label className="check"><input type="checkbox" checked={items} onChange={(e) => setItems(e.target.checked)} /> Vật phẩm</label>
        <ul className="seats">
          {SEATS.map((seat) => (
            <li key={seat}>
              <SeatBadge seat={seat} />
              <span className="grow">{SEAT_NAME[seat]}</span>
              <select aria-label={`Ghế ${SEAT_NAME[seat]}`} value={choices[seat]} onChange={(e) => setChoices(choices.map((c, i) => (i === seat ? (e.target.value as Choice) : c)))}>
                {(Object.keys(LABEL) as Choice[]).map((k) => <option key={k} value={k}>{LABEL[k]}</option>)}
              </select>
              {skills && choices[seat] !== 'none' && (
                <select aria-label={`Nhân vật ghế ${SEAT_NAME[seat]}`} title={SKILLS[CHARACTERS[characters[seat]].skill].description} value={characters[seat]} onChange={(e) => setCharacters(characters.map((c, i) => (i === seat ? e.target.value : c)))}>
                  {Object.values(CHARACTERS).map((c) => <option key={c.id} value={c.id}>{c.name} · {SKILLS[c.skill].name}</option>)}
                </select>
              )}
            </li>
          ))}
        </ul>
        {skills && (
          <ul className="plain hint">
            {Object.values(CHARACTERS).map((c) => <li key={c.id}><span><b>{c.name} · {SKILLS[c.skill].name}</b> — {SKILLS[c.skill].description}</span></li>)}
          </ul>
        )}
        {items && (
          <>
            <p className="hint">Dừng đúng ô có hộp thì nhặt được một vật phẩm (giữ tối đa 2, dùng một cái mỗi lượt).</p>
            <ul className="plain hint">
              {Object.values(ITEMS).map((i) => <li key={i.id}><span><b>{i.presentation.fallback} {i.name}</b> — {i.description}</span></li>)}
            </ul>
          </>
        )}
        <label>Luật
          <select value={preset} onChange={(e) => setPreset(e.target.value as RulePreset)}>
            {(Object.keys(PRESET_LABEL) as RulePreset[]).map((k) => <option key={k} value={k}>{PRESET_LABEL[k]}</option>)}
          </select>
        </label>
        <p className="hint">{HELP[preset]}</p>
        <label className="check"><input type="checkbox" checked={stopOnFirstWinner} onChange={(e) => setStop(e.target.checked)} /> Kết thúc khi có người thắng đầu tiên</label>
        {problem && <p className="err">{problem}</p>}
        <button className="btn primary big" disabled={!!problem} onClick={start}>Bắt đầu</button>
      </section>
    </div>
  );
}
