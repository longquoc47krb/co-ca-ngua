import { useState } from 'react';
import { CHARACTERS, ITEMS, SKILLS, type RulePreset, type Seat, seatLooks } from '@ccn/engine';
import { startLocal, type LocalPlayer } from '../local';
import { saveBotOutfit, saveOutfit, savedBotOutfit, savedOutfit } from '../outfit';
import { OutfitPicker } from '../OutfitPicker';
import { useGame } from '../store';
import { Looks } from '../looks';
import { THEME } from '../theme';
import { DiceSelect, Icon, Portrait, PRESET_HELP, PRESET_LABEL, SeatBadge } from '../ui';

type Choice = LocalPlayer | 'none';
const LABEL: Record<Choice, string> = { human: 'Người chơi', easy: 'Máy Dễ', medium: 'Máy Vừa', hard: 'Máy Khó', none: 'Để trống' };
const SEATS: Seat[] = [0, 1, 2, 3];
// trận offline không có đồng hồ lượt
const helpText = (preset: RulePreset, dice: 1 | 2) => PRESET_HELP[preset][dice].replace(/, (15|20) giây\/lượt/, '');

export function LocalSetup() {
  const profile = useGame((s) => s.profile);
  const [choices, setChoices] = useState<Choice[]>(['human', 'medium', 'medium', 'medium']);
  const [preset, setPreset] = useState<RulePreset>('chuan-viet');
  const [dice, setDice] = useState<1 | 2>(1);
  const [stopOnFirstWinner, setStop] = useState(false);
  const [skills, setSkills] = useState(true);
  const [items, setItems] = useState(true);
  const [characters, setCharacters] = useState(() => SEATS.map((seat) => Object.keys(CHARACTERS)[seat]));
  // áo khoác nhớ theo người (người thứ mấy trên máy), không theo ghế
  const [outfits, setOutfits] = useState(() => SEATS.map((_, i) => savedOutfit(i)));
  const [botOutfits, setBotOutfits] = useState(() => SEATS.map(savedBotOutfit));
  const humanSeats = SEATS.filter((seat) => choices[seat] === 'human');
  const humans = choices.filter((c) => c === 'human').length;
  const players = choices.filter((c) => c !== 'none').length;
  const active = SEATS.filter((seat) => choices[seat] !== 'none');
  const outfitOf = (seat: Seat) => (choices[seat] === 'human' ? outfits[humanSeats.indexOf(seat)] : botOutfits[seat]);
  const takenBy = (seat: Seat) => active.filter((other) => other !== seat).map(outfitOf);
  // người chọn trước được giữ màu
  const looks = seatLooks(THEME, [...humanSeats, ...active.filter((s) => choices[s] !== 'human')].map((seat) => ({ seat, outfit: outfitOf(seat) })));
  const problem = players < 2 ? 'Cần ít nhất 2 ghế có người chơi' : humans === 0 ? 'Cần ít nhất 1 người chơi' : null;

  const start = () => {
    let n = 0;
    startLocal({
      preset, dice, stopOnFirstWinner, items,
      players: SEATS.flatMap((seat) => {
        const player = choices[seat];
        if (player === 'none') return [];
        const name = player !== 'human' ? `${LABEL[player]} (${looks[seat].name})`
          : humans > 1 ? `Người chơi ${++n}` : profile?.displayName ?? 'Bạn';
        return [{ seat, player, name, outfit: looks[seat].outfit, character: skills ? characters[seat] : undefined }];
      }),
    });
  };

  return (
    <Looks.Provider value={looks}>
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
              <span className="grow">{looks[seat].name}</span>
              <select aria-label={`Ghế ${looks[seat].name}`} value={choices[seat]} onChange={(e) => setChoices(choices.map((c, i) => (i === seat ? (e.target.value as Choice) : c)))}>
                {(Object.keys(LABEL) as Choice[]).map((k) => <option key={k} value={k}>{LABEL[k]}</option>)}
              </select>
              {skills && choices[seat] !== 'none' && (
                <select aria-label={`Nhân vật ghế ${looks[seat].name}`} title={SKILLS[CHARACTERS[characters[seat]].skill].description} value={characters[seat]} onChange={(e) => setCharacters(characters.map((c, i) => (i === seat ? e.target.value : c)))}>
                  {Object.values(CHARACTERS).map((c) => <option key={c.id} value={c.id}>{c.name} · {SKILLS[c.skill].name}</option>)}
                </select>
              )}
            </li>
          ))}
        </ul>
        {humanSeats.map((seat, i) => (
          <OutfitPicker key={seat} seat={seat} title={humans > 1 ? `Người chơi ${i + 1}` : 'Ngựa của bạn'} value={outfits[i]} taken={takenBy(seat)}
            onChange={(id) => { saveOutfit(i, id); setOutfits(outfits.map((o, j) => (j === i ? id : o))); }} />
        ))}
        <div className="bot-colors">
        {active.filter((seat) => choices[seat] !== 'human').map((seat) => (
          <OutfitPicker key={seat} compact seat={seat} title={`${LABEL[choices[seat]]} (${looks[seat].name})`} value={botOutfits[seat]} taken={takenBy(seat)}
            onChange={(id) => { saveBotOutfit(seat, id); setBotOutfits(botOutfits.map((o, s) => (s === seat ? id : o))); }} />
        ))}
        </div>
        {skills && (
          <ul className="plain hint">
            {Object.values(CHARACTERS).map((c) => <li key={c.id}><Portrait id={c.id} size={28} /><span><b>{c.name} · {SKILLS[c.skill].name}</b> — {SKILLS[c.skill].description}</span></li>)}
          </ul>
        )}
        {items && (
          <>
            <p className="hint">Dừng đúng ô có hộp thì nhặt được một vật phẩm (giữ tối đa 2, dùng một cái mỗi lượt).</p>
            <ul className="plain hint">
              {Object.values(ITEMS).map((i) => <li key={i.id}><span><b><Icon from={THEME.assets.itemIcons} name={i.presentation.icon} fallback="" /> {i.name}</b> — {i.description}</span></li>)}
            </ul>
          </>
        )}
        <label>Luật
          <select value={preset} onChange={(e) => setPreset(e.target.value as RulePreset)}>
            {(Object.keys(PRESET_LABEL) as RulePreset[]).map((k) => <option key={k} value={k}>{PRESET_LABEL[k]}</option>)}
          </select>
        </label>
        <DiceSelect value={dice} onChange={setDice} />
        <p className="hint">{helpText(preset, dice)}</p>
        <label className="check"><input type="checkbox" checked={stopOnFirstWinner} onChange={(e) => setStop(e.target.checked)} /> Kết thúc khi có người thắng đầu tiên</label>
        {problem && <p className="err">{problem}</p>}
        <button className="btn primary big" disabled={!!problem} onClick={start}>Bắt đầu</button>
      </section>
    </div>
    </Looks.Provider>
  );
}
