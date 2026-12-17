import { useState } from 'react';
import type { RulePreset, Seat } from '@ccn/engine';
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
  const humans = choices.filter((c) => c === 'human').length;
  const players = choices.filter((c) => c !== 'none').length;
  const problem = players < 2 ? 'Cần ít nhất 2 ghế có người chơi' : humans === 0 ? 'Cần ít nhất 1 người chơi' : null;

  const start = () => {
    let n = 0;
    startLocal({
      preset, stopOnFirstWinner,
      players: SEATS.flatMap((seat) => {
        const player = choices[seat];
        if (player === 'none') return [];
        const name = player !== 'human' ? `${LABEL[player]} (${SEAT_NAME[seat]})`
          : humans > 1 ? `Người chơi ${++n}` : profile?.displayName ?? 'Bạn';
        return [{ seat, player, name }];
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
        <ul className="seats">
          {SEATS.map((seat) => (
            <li key={seat}>
              <SeatBadge seat={seat} />
              <span className="grow">{SEAT_NAME[seat]}</span>
              <select aria-label={`Ghế ${SEAT_NAME[seat]}`} value={choices[seat]} onChange={(e) => setChoices(choices.map((c, i) => (i === seat ? (e.target.value as Choice) : c)))}>
                {(Object.keys(LABEL) as Choice[]).map((k) => <option key={k} value={k}>{LABEL[k]}</option>)}
              </select>
            </li>
          ))}
        </ul>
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
