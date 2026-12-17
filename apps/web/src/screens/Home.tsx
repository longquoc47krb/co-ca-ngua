import { useCallback, useEffect, useState } from 'react';
import { seatLooks } from '@ccn/engine';
import { Looks } from '../looks';
import { THEME } from '../theme';
import { emit } from '../net';
import { saveBotOutfit, saveOutfit, savedBotOutfit, savedOutfit } from '../outfit';
import { OutfitPicker } from '../OutfitPicker';
import { useGame } from '../store';
import { DICE_LABEL, DiceSelect, PRESET_HELP, PRESET_LABEL } from '../ui';

type Preset = 'chuan-viet' | 'nhanh';
// chơi nhanh: người ở ghế 0, ba máy ở các ghế còn lại
const BOTS = [{ seat: 1, level: 'easy' }, { seat: 2, level: 'medium' }, { seat: 3, level: 'medium' }] as const;
interface RoomRow { roomId: string; inviteCode: string; name: string; players: number; maxPlayers: number; rulePreset: Preset; dice: 1 | 2 }

export function Home() {
  const profile = useGame((s) => s.profile)!;
  const say = useGame((s) => s.say);
  const [preset, setPreset] = useState<Preset>('chuan-viet');
  const [dice, setDice] = useState<1 | 2>(1);
  const [isPrivate, setIsPrivate] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [code, setCode] = useState('');
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [outfit, setOutfit] = useState(() => savedOutfit(0));
  const [botOutfits, setBotOutfits] = useState(() => [0, 1, 2, 3].map(savedBotOutfit));
  const looks = seatLooks(THEME, [{ seat: 0, outfit }, ...BOTS.map(({ seat }) => ({ seat, outfit: botOutfits[seat] }))]);

  const load = useCallback(async () => {
    const r = await emit('room:list', {});
    if (r.ok) setRooms(r.rooms);
  }, []);
  useEffect(() => { void load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);

  const guard = async (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) say(r.message ?? 'Không thực hiện được');
    return r.ok;
  };

  const quickPlay = () => guard(async () => {
    const c = await emit('room:create', { rulePreset: preset, dice, isPrivate: true, maxPlayers: 4 });
    if (!c.ok) return c;
    // áo gửi trước khi bắt đầu; không gửi được thì dùng màu mặc định, không chặn trận
    if (outfit) await emit('room:outfit', { outfitId: outfit });
    for (const { seat, level } of BOTS) {
      const b = await emit('room:addBot', { difficulty: level, seat });
      if (!b.ok) return b;
      if (botOutfits[seat]) await emit('room:outfit', { outfitId: botOutfits[seat], seat });
    }
    return emit('room:start', {});
  });
  const create = () => guard(() => emit('room:create', { rulePreset: preset, dice, isPrivate, maxPlayers }));
  const join = (payload: object) => guard(() => emit('room:join', payload));

  return (
    <div className="page">
      <header className="topbar">
        <div><b>{profile.displayName}</b> <span className="muted">· {profile.publicId}</span></div>
        <div className="muted">{profile.stats.games} trận · {profile.stats.wins} thắng</div>
        <button className="btn" onClick={() => useGame.getState().setUi({ profileOpen: true })}>Hồ sơ</button>
      </header>

      {!profile.recoveryConfirmed && (
        <div className="notice">Bạn chưa xác nhận đã lưu mã khôi phục. Mất thiết bị là mất hồ sơ. <button className="btn link" onClick={() => useGame.getState().setUi({ profileOpen: true })}>Tạo mã mới và lưu ngay</button></div>
      )}

      <div className="grid2">
        <section className="card">
          <h2>Chơi ngay</h2>
          <label>Luật
            <select value={preset} onChange={(e) => setPreset(e.target.value as Preset)}>
              {(Object.keys(PRESET_LABEL) as Preset[]).map((k) => <option key={k} value={k}>{PRESET_LABEL[k]}</option>)}
            </select>
          </label>
          <DiceSelect value={dice} onChange={setDice} />
          <p className="hint">{PRESET_HELP[preset][dice]}</p>
          <Looks.Provider value={looks}>
            <OutfitPicker seat={0} title="Ngựa của bạn" value={outfit} taken={BOTS.map(({ seat }) => botOutfits[seat])}
              onChange={(id) => { saveOutfit(0, id); setOutfit(id); }} />
            <div className="bot-colors">
            {BOTS.map(({ seat }, i) => (
              <OutfitPicker key={seat} compact seat={seat} title={`Máy ${i + 1}`} value={botOutfits[seat]} taken={[outfit, ...botOutfits.filter((_, s) => s !== seat)]}
                onChange={(id) => { saveBotOutfit(seat, id); setBotOutfits(botOutfits.map((o, s) => (s === seat ? id : o))); }} />
            ))}
            </div>
          </Looks.Provider>
          <button className="btn primary big" disabled={busy} onClick={quickPlay}>Chơi với 3 máy</button>
          <button className="btn" onClick={() => useGame.getState().set({ localSetup: true })}>Chơi trên máy này (offline, chung máy)</button>
          <hr />
          <div className="row">
            <label className="grow">Số người<select value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))}><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option></select></label>
            <label className="check"><input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} /> Phòng riêng</label>
          </div>
          <button className="btn" disabled={busy} onClick={create}>Tạo phòng với bạn bè</button>
          <hr />
          <label>Vào bằng mã mời
            <div className="row">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} placeholder="ABC123" spellCheck={false} />
              <button className="btn" disabled={busy || code.length < 4} onClick={() => join({ inviteCode: code })}>Vào</button>
            </div>
          </label>
        </section>

        <section className="card">
          <div className="row between"><h2>Phòng đang mở</h2><button className="btn link" onClick={load}>Làm mới</button></div>
          {rooms.length === 0 && <p className="muted">Chưa có phòng công khai nào. Hãy tạo một phòng!</p>}
          <ul className="rooms">
            {rooms.map((r) => (
              <li key={r.roomId}>
                <div><b>{r.name}</b><div className="muted">{PRESET_LABEL[r.rulePreset]} · {DICE_LABEL[r.dice]} · {r.players}/{r.maxPlayers} người</div></div>
                <button className="btn" disabled={busy} onClick={() => join({ roomId: r.roomId })}>Vào</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
