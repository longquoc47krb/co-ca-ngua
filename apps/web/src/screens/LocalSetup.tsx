import { useState } from 'react';
import { CHARACTERS, SKILLS, type RulePreset, type Seat, seatLooks } from '@ccn/engine';
import { CharacterPicker } from '../CharacterPicker';
import { Guide } from '../Guide';
import { HorseArt } from '../HorseArt';
import { startLocal, type LocalPlayer } from '../local';
import { lastArena, rememberArena } from '../arena';
import { ResumeButton } from '../ResumeButton';
import { gateMatch } from '../preload';
import { saveBotOutfit, saveOutfit, savedBotOutfit, savedOutfit } from '../outfit';
import { sandboxUnlocked, setSandbox, tapCounter } from '../sandboxGate';
import { useGame } from '../store';
import { Looks } from '../looks';
import { THEME } from '../theme';
import { Glyph, modeOf, modeSettings, Modal, Portrait, RuleSettings, Screen, SeatBadge, TeamBadge, Toggle, ArenaSetting } from '../ui';
import { Wardrobe } from '../Wardrobe';

type Choice = LocalPlayer | 'none';
const LABEL: Record<Choice, string> = { human: 'Người chơi', easy: 'Máy Dễ', medium: 'Máy Vừa', hard: 'Máy Khó', none: 'Để trống' };
const SEATS: Seat[] = [0, 1, 2, 3];

export function LocalSetup() {
  const profile = useGame((s) => s.profile);
  const [choices, setChoices] = useState<Choice[]>(['human', 'medium', 'medium', 'medium']);
  const [preset, setPreset] = useState<RulePreset>('chuan-viet');
  const [dice, setDice] = useState<1 | 2>(1);
  const [arena, setArena] = useState(lastArena);
  const [stopOnFirstWinner, setStop] = useState(false);
  const [teams, setTeams] = useState(false);
  const [skills, setSkills] = useState(true);
  const [items, setItems] = useState(true);
  const [characters, setCharacters] = useState(() => SEATS.map((seat) => Object.keys(CHARACTERS)[seat]));
  // áo khoác nhớ theo người (người thứ mấy trên máy), không theo ghế
  const [outfits, setOutfits] = useState(() => SEATS.map((_, i) => savedOutfit(i)));
  const [botOutfits, setBotOutfits] = useState(() => SEATS.map(savedBotOutfit));
  const [open, setOpen] = useState<{ seat: Seat; view: 'seat' | 'character' | 'wardrobe' } | null>(null);
  const [guide, setGuide] = useState(false);
  const [tap] = useState(() => tapCounter());
  const secretTap = () => {
    const left = tap(performance.now());
    const on = sandboxUnlocked();
    if (left === 0) {
      setSandbox(!on);
      useGame.getState().say(on ? 'Đã tắt chế độ thử nghiệm' : 'Đã bật chế độ thử nghiệm: bắt đầu trận rồi chạm nút tia sét');
    } else if (left <= 3) useGame.getState().say(`Chạm thêm ${left} lần để ${on ? 'tắt' : 'bật'} chế độ thử nghiệm`);
  };
  const humanSeats = SEATS.filter((seat) => choices[seat] === 'human');
  const humans = humanSeats.length;
  const players = choices.filter((c) => c !== 'none').length;
  const active = SEATS.filter((seat) => choices[seat] !== 'none');
  const outfitOf = (seat: Seat) => (choices[seat] === 'human' ? outfits[humanSeats.indexOf(seat)] : botOutfits[seat]);
  const takenBy = (seat: Seat) => active.filter((other) => other !== seat).map(outfitOf);
  // người chọn trước được giữ màu
  const looks = seatLooks(THEME, [...humanSeats, ...active.filter((s) => choices[s] !== 'human')].map((seat) => ({ seat, outfit: outfitOf(seat) })));
  const problem = players < 2 ? 'Cần ít nhất 2 ghế có người chơi' : humans === 0 ? 'Cần ít nhất 1 người chơi' : null;
  const nameOf = (seat: Seat) => {
    const choice = choices[seat];
    if (choice !== 'human') return LABEL[choice];
    return humans > 1 ? `Người chơi ${humanSeats.indexOf(seat) + 1}` : profile?.displayName ?? 'Bạn';
  };

  const setOutfit = (seat: Seat, id: string) => {
    if (choices[seat] === 'human') {
      const i = humanSeats.indexOf(seat);
      saveOutfit(i, id);
      setOutfits(outfits.map((o, j) => (j === i ? id : o)));
    } else {
      saveBotOutfit(seat, id);
      setBotOutfits(botOutfits.map((o, s) => (s === seat ? id : o)));
    }
  };

  const start = async () => {
    await gateMatch();
    let n = 0, bots = 0;
    startLocal({
      preset, arena, dice, teams, stopOnFirstWinner: !teams && stopOnFirstWinner, items: items || sandboxUnlocked(), sandbox: sandboxUnlocked(),
      players: SEATS.flatMap((seat) => {
        const player = choices[seat];
        if (player === 'none') return [];
        // tên ngắn để vừa thẻ người chơi; màu ghế đã có huy hiệu riêng
        const name = player !== 'human' ? `Máy ${++bots} (${LABEL[player].slice(4)})`
          : humans > 1 ? `Người chơi ${++n}` : profile?.displayName ?? 'Bạn';
        return [{ seat, player, name, outfit: looks[seat].outfit, character: skills ? characters[seat] : undefined }];
      }),
    });
  };

  return (
    <Looks.Provider value={looks}>
    <Screen title="Chơi với máy" onTitleTap={secretTap} className="setup" onBack={() => useGame.getState().set({ localSetup: false })}
      action={<button className="icon-btn" aria-label="Hướng dẫn" title="Hướng dẫn" onClick={() => setGuide(true)}><Glyph name="info" /></button>}
      footer={<>
        {problem && <p className="err" role="alert">{problem}</p>}
        <button className="btn primary huge" disabled={!!problem} onClick={start}>Bắt đầu trận</button>
      </>}>
      <ResumeButton />
      <div className="setup-cols">
      <section className="card seat-list" aria-label="Ghế">
        {SEATS.map((seat) => (
          <button key={seat} className={`seat-row ${choices[seat] === 'none' ? 'empty' : ''}`} aria-label={`Ghế ${looks[seat].name}`} onClick={() => setOpen({ seat, view: 'seat' })}>
            <span className="avatar" style={{ ['--c' as any]: looks[seat].color }}>
              {choices[seat] === 'none' ? <Glyph name="plus" /> : skills ? <Portrait id={characters[seat]} size={44} /> : <HorseArt seat={seat} value={outfitOf(seat)} />}
            </span>
            <SeatBadge seat={seat} />
            {teams && <TeamBadge seat={seat} />}
            <b className="name">{nameOf(seat)}</b>
            <span className="value">{choices[seat] !== 'none' && (skills ? CHARACTERS[characters[seat]].name : looks[seat].name)}</span>
            <Glyph name="next" />
          </button>
        ))}
      </section>
      <section className="card settings">
        <ArenaSetting value={arena} onChange={(id) => { setArena(id); rememberArena(id); }} />
        <RuleSettings mode={modeOf(preset, items, skills)} dice={dice} onDice={setDice} teams={teams}
          onTeams={(on) => { setTeams(on); if (on) setChoices((list) => list.map((c) => (c === 'none' ? 'medium' : c))); }}
          onMode={(mode) => { const m = modeSettings(mode, items, skills); setPreset(m.rulePreset); setItems(m.items); setSkills(m.characters); }} />
        {preset === 'nhanh' && <Toggle label="Nhân vật & kỹ năng" icon="bolt" checked={skills} onChange={setSkills} />}
        {preset === 'nhanh' && <Toggle label="Vật phẩm" icon="gift" checked={items} onChange={setItems} />}
        {!teams && preset !== 'nhanh' && <Toggle label="Kết thúc khi có người thắng đầu tiên" icon="flag" checked={stopOnFirstWinner} onChange={setStop} />}
      </section>
      </div>
      <p className="caption">Không cần mạng. Chọn nhiều ghế “Người chơi” để chuyền tay nhau trên cùng một máy.</p>

      {guide && <Guide onClose={() => setGuide(false)} />}
      {open?.view === 'seat' && (
        <Modal title={`Ghế ${looks[open.seat].name}`} onClose={() => setOpen(null)}>
          <div className="choice-grid" role="radiogroup" aria-label="Ai ngồi ghế này">
            {(Object.keys(LABEL) as Choice[]).filter((k) => !teams || k !== 'none').map((k) => (
              <button key={k} role="radio" aria-checked={choices[open.seat] === k} className={`btn ${choices[open.seat] === k ? 'on' : ''}`}
                onClick={() => setChoices(choices.map((c, i) => (i === open.seat ? k : c)))}>{LABEL[k]}</button>
            ))}
          </div>
          {choices[open.seat] !== 'none' && (
            <>
              {skills && (
                <button className="seat-row" onClick={() => setOpen({ ...open, view: 'character' })}>
                  <span className="avatar"><Portrait id={characters[open.seat]} size={44} /></span>
                  <span className="grow"><b>{CHARACTERS[characters[open.seat]].name}</b><small>{SKILLS[CHARACTERS[characters[open.seat]].skill].name}</small></span>
                  Đổi nhân vật<Glyph name="next" />
                </button>
              )}
              <button className="seat-row" onClick={() => setOpen({ ...open, view: 'wardrobe' })}>
                <span className="avatar"><HorseArt seat={open.seat} value={outfitOf(open.seat)} /></span>
                <span className="grow"><b>{looks[open.seat].name}</b><small>Màu áo</small></span>
                Đổi áo<Glyph name="next" />
              </button>
            </>
          )}
          <button className="btn primary big" onClick={() => setOpen(null)}>Xong</button>
        </Modal>
      )}
      {open?.view === 'character' && (
        <CharacterPicker value={characters[open.seat]} onClose={() => setOpen({ ...open, view: 'seat' })}
          onConfirm={(id) => setCharacters(characters.map((c, i) => (i === open.seat ? id : c)))} />
      )}
      {open?.view === 'wardrobe' && (
        <Wardrobe title={nameOf(open.seat)} seat={open.seat} value={outfitOf(open.seat)} taken={takenBy(open.seat)}
          onConfirm={(id) => setOutfit(open.seat, id)} onClose={() => setOpen({ ...open, view: 'seat' })} />
      )}
    </Screen>
    </Looks.Provider>
  );
}
