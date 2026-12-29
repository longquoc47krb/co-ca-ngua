import { FriendsButton } from '../Friends';
import { useCallback, useEffect, useRef, useState } from 'react';
import { findOutfit, seatLooks, type Seat, formatOutfit, outfitColorId, parseOutfit } from '@ccn/engine';
import { CharacterPicker } from '../CharacterPicker';
import { Guide } from '../Guide';
import { HorseArt } from '../HorseArt';
import { Looks } from '../looks';
import { emit } from '../net';
import { gateMatch } from '../preload';
import { saveBotOutfit, savedBotOutfit, setMyOutfit, useMyOutfit } from '../outfit';
import { ResumeButton } from '../ResumeButton';
import { THEME } from '../theme';
import { useGame } from '../store';
import { Art, DICE_LABEL, Glyph, Modal, MODE_LABEL, modeHelp, modeSettings, PRESET_LABEL, PlayModeCards, RuleSettings, type GameMode, Setting, SoundButton, Toggle } from '../ui';
import { Wardrobe } from '../Wardrobe';
import { FarmLobby, Stage, useFarm, WfButton, WfTile, Wordmark } from './Welcome';

type Preset = 'chuan-viet' | 'nhanh';
// chơi nhanh: người ở ghế 0, ba máy ở các ghế còn lại
const BOTS = [{ seat: 1, level: 'easy' }, { seat: 2, level: 'medium' }, { seat: 3, level: 'medium' }] as const;
interface RoomRow { roomId: string; inviteCode: string; name: string; players: number; maxPlayers: number; rulePreset: Preset; dice: 1 | 2 }
type Sheet = 'create' | 'join' | 'guide' | 'characters' | 'quick' | { wardrobe: number } | null;

export function Home() {
  const profile = useGame((s) => s.profile)!;
  const connected = useGame((s) => s.connected);
  const say = useGame((s) => s.say);
  const [mode, setMode] = useState<GameMode>('co-dien');
  const [teams, setTeams] = useState(false);
  const [extras, setExtras] = useState({ items: true, characters: true }); // công tắc riêng của Tốc chiến
  const config = { ...modeSettings(mode, extras.items, extras.characters), teams };
  const [dice, setDice] = useState<1 | 2>(1);
  const [isPrivate, setIsPrivate] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const outfit = useMyOutfit((s) => s.outfit);
  const farm = useFarm();
  const [botOutfits, setBotOutfits] = useState(() => [0, 1, 2, 3].map(savedBotOutfit));
  const looks = seatLooks(THEME, [{ seat: 0, outfit }, ...BOTS.map(({ seat }) => ({ seat, outfit: botOutfits[seat] }))]);
  // chặn bấm đúp: state chưa kịp cập nhật giữa hai lần chạm
  const running = useRef(false);

  const guard = async (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    const r = await fn();
    running.current = false;
    setBusy(false);
    if (!r.ok) say(r.message ?? 'Không thực hiện được');
    return r.ok;
  };

  const extraToggles = mode === 'toc-chien' && (
    <>
      <Toggle label="Nhân vật & kỹ năng" icon="bolt" checked={extras.characters} onChange={(characters) => setExtras((e) => ({ ...e, characters }))} />
      <Toggle label="Vật phẩm" icon="gift" checked={extras.items} onChange={(items) => setExtras((e) => ({ ...e, items }))} />
    </>
  );

  const quickPlay = () => guard(async () => {
    await gateMatch();
    const c = await emit('room:create', { ...config, dice, isPrivate: true, maxPlayers: 4 });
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

  // mũi tên đổi nhanh màu áo, giữ nguyên bờm, lông và kiểu áo đã chọn
  const colors = ['', ...THEME.outfits.map((o) => o.id)];
  const cycle = (step: number) => {
    const color = colors[(colors.indexOf(outfitColorId(outfit) ?? '') + step + colors.length) % colors.length];
    const parts = parseOutfit(THEME, outfit) ?? parseOutfit(THEME, color);
    setMyOutfit(color ? formatOutfit({ ...parts!, color }) : '');
  };
  const openProfile = () => useGame.getState().setUi({ profileOpen: true });
  const wardrobeSeat = typeof sheet === 'object' && sheet ? (sheet.wardrobe as Seat) : null;

  const sheets = (
    <>
      {sheet === 'guide' && <Guide onClose={() => setSheet(null)} />}
      {sheet === 'characters' && <CharacterPicker value="" onClose={() => setSheet(null)} />}
      {sheet === 'quick' && (
        <Modal title="Chơi nhanh" onClose={() => setSheet(null)}>
          <div className="settings"><RuleSettings mode={mode} dice={dice} teams={teams} onMode={setMode} onDice={setDice} onTeams={setTeams} />{extraToggles}</div>
          <p className="hint">{modeHelp(mode, dice)}</p>
          <h3>Áo của máy</h3>
          {BOTS.map(({ seat }, i) => (
            <button key={seat} className="seat-row" aria-label={`Màu áo · Máy ${i + 1}`} onClick={() => setSheet({ wardrobe: seat })}>
              <span className="avatar"><HorseArt seat={seat} value={botOutfits[seat]} /></span>
              <b>Máy {i + 1}</b><span className="grow" />{findOutfit(THEME, botOutfits[seat])?.name ?? 'Mặc định'}<Glyph name="next" />
            </button>
          ))}
          <button className="btn primary big" onClick={() => setSheet(null)}>Xong</button>
        </Modal>
      )}
      {wardrobeSeat !== null && (
        <Wardrobe title={wardrobeSeat === 0 ? 'Ngựa của bạn' : `Máy ${wardrobeSeat}`} seat={wardrobeSeat}
          value={wardrobeSeat === 0 ? outfit : botOutfits[wardrobeSeat]}
          taken={[0, 1, 2, 3].filter((s) => s !== wardrobeSeat).map((s) => (s === 0 ? outfit : botOutfits[s]))}
          onConfirm={(id) => {
            if (wardrobeSeat === 0) { setMyOutfit(id); return; }
            saveBotOutfit(wardrobeSeat, id);
            setBotOutfits((list) => list.map((o, s) => (s === wardrobeSeat ? id : o)));
          }}
          onClose={() => setSheet(wardrobeSeat === 0 ? null : 'quick')} />
      )}
      {sheet === 'create' && (
        <Modal title="Tạo phòng" onClose={() => setSheet(null)}>
          <div className="settings">
            <PlayModeCards teams={teams} maxPlayers={maxPlayers} onChange={(v) => { setTeams(v.teams); setMaxPlayers(v.maxPlayers); }} />
            <RuleSettings mode={mode} dice={dice} teams={teams} onMode={setMode} onDice={setDice} onTeams={setTeams} />
            {extraToggles}
            <Setting label="Số người" icon="users" value={teams ? 4 : maxPlayers} disabled={teams} onChange={(v) => setMaxPlayers(Number(v))}>
              <option value={2}>2</option><option value={3}>3</option><option value={4}>4</option>
            </Setting>
            <Toggle label="Phòng riêng" icon="lock" checked={isPrivate} onChange={setIsPrivate} />
          </div>
          <p className="hint">{modeHelp(mode, dice)}</p>
          <button className="btn primary big" disabled={busy} onClick={() => guard(async () => { await gateMatch(); return emit('room:create', { ...config, dice, isPrivate, maxPlayers: teams ? 4 : maxPlayers }); })}>{busy ? 'Đang tạo…' : 'Tạo phòng với bạn bè'}</button>
        </Modal>
      )}
      {sheet === 'join' && <Join busy={busy} onCreate={() => setSheet('create')} onJoin={(payload) => void guard(async () => { await gateMatch(); return emit('room:join', payload); })} onClose={() => setSheet(null)} />}
    </>
  );

  const notices = (
    <>
      {!profile.recoveryConfirmed && (
        <button className="notice" onClick={openProfile}>Bạn chưa xác nhận đã lưu mã khôi phục. <u>Tạo mã mới và lưu ngay</u></button>
      )}
      {!connected && <p className="notice" role="status">Chưa kết nối được máy chủ. Chơi chung máy vẫn dùng được.</p>}
    </>
  );

  if (farm) {
    return (
      <Looks.Provider value={looks}>
        <FarmLobby meadow={farm} className="lobby home farm" outfit={outfit}
          chip={
            <button className="player-chip" onClick={openProfile} aria-label="Hồ sơ" title={`Hồ sơ ${profile.publicId}`}>
              <span className="avatar" style={{ ['--c' as any]: looks[0].color }}><HorseArt value={outfit} /></span>
              <span><b>{profile.displayName}</b><small>{profile.stats.wins} trận thắng</small></span>
            </button>
          }
          tools={<><FriendsButton /><SoundButton /><button className="icon-btn" aria-label="Cài đặt tài khoản" title="Cài đặt tài khoản" onClick={openProfile}><Glyph name="profile" /></button></>}
          under={<button className="btn pill wf-outfit" onClick={() => setSheet({ wardrobe: 0 })}><Glyph name="shirt" /> Đổi áo</button>}
          above={<>{notices}<ResumeButton /></>}
          menu={
            <>
              <WfButton tone="gold" className="quick" disabled={busy} onClick={quickPlay} icon={<Art from={THEME.assets.lobbyArt} frame="dice" className="wf-pic"><Glyph name="dice" /></Art>}>{busy ? 'Đang vào trận…' : 'Chơi nhanh'}</WfButton>
              <WfButton tone="blue" onClick={() => useGame.getState().set({ localSetup: true })} icon={<Glyph name="users" />}>Chơi chung máy</WfButton>
              <WfButton tone="violet" ribbon="Multiplayer" onClick={() => setSheet('join')} icon={<Art from={THEME.assets.welcomeArt} frame="online" className="wf-pic white" />}>Chơi online</WfButton>
              <button className="wf-tune" onClick={() => setSheet('quick')}>Tùy chỉnh chơi nhanh: {MODE_LABEL[mode]} · {DICE_LABEL[dice]}{teams ? ' · 2v2' : ''}</button>
            </>
          }
          tiles={
            <>
              <WfTile frame="tile_create" label="Tạo phòng" onClick={() => setSheet('create')}><Art from={THEME.assets.lobbyArt} frame="create_room" className="wf-tile-pic"><Glyph name="plus" /></Art></WfTile>
              <WfTile frame="tile_characters" label="Nhân vật" onClick={() => setSheet('characters')}><Glyph name="profile" /></WfTile>
              <WfTile frame="tile_join" label="Vào phòng" onClick={() => setSheet('join')}><Art from={THEME.assets.lobbyArt} frame="join_room" className="wf-tile-pic"><Glyph name="exit" /></Art></WfTile>
              <WfTile frame="tile_guide" label="Hướng dẫn" onClick={() => setSheet('guide')}><Glyph name="rules" /></WfTile>
            </>
          }>
          {sheets}
        </FarmLobby>
      </Looks.Provider>
    );
  }

  return (
    <Looks.Provider value={looks}>
    <div className="lobby home">
      <header className="lobby-head">
        <button className="player-chip" onClick={openProfile} aria-label="Hồ sơ" title={`Hồ sơ ${profile.publicId}`}>
          <span className="avatar" style={{ ['--c' as any]: looks[0].color }}><HorseArt value={outfit} /></span>
          <span><b>{profile.displayName}</b><small>{profile.stats.wins} trận thắng</small></span>
        </button>
        <span className="grow" />
        <FriendsButton />
        <SoundButton />
        <button className="icon-btn" aria-label="Cài đặt tài khoản" title="Cài đặt tài khoản" onClick={openProfile}><Glyph name="profile" /></button>
      </header>

      <div className="lobby-show">
        <Wordmark />
        <Stage outfit={outfit}>
          <button className="stage-arrow prev icon-btn" aria-label="Áo trước" onClick={() => cycle(-1)}><Glyph name="back" /></button>
          <button className="stage-arrow next icon-btn" aria-label="Áo sau" onClick={() => cycle(1)}><Glyph name="next" /></button>
        </Stage>
        <button className="btn pill" onClick={() => setSheet({ wardrobe: 0 })}><Glyph name="shirt" /> Đổi áo</button>
      </div>

      <div className="lobby-actions">
        {!profile.recoveryConfirmed && (
          <button className="notice" onClick={openProfile}>Bạn chưa xác nhận đã lưu mã khôi phục. <u>Tạo mã mới và lưu ngay</u></button>
        )}
        {!connected && <p className="notice" role="status">Chưa kết nối được máy chủ. Chơi chung máy vẫn dùng được.</p>}
        <ResumeButton />
        <button className="btn primary huge quick" disabled={busy} onClick={quickPlay}>
          <Art from={THEME.assets.lobbyArt} frame="dice" className="btn-art"><Glyph name="dice" /></Art>
          {busy ? 'Đang vào trận…' : 'Chơi nhanh'}
        </button>
        <button className="btn xl local" onClick={() => useGame.getState().set({ localSetup: true })}><Glyph name="users" /> Chơi chung máy</button>
        <button className="btn link tune" onClick={() => setSheet('quick')}>Tùy chỉnh chơi nhanh: {MODE_LABEL[mode]} · {DICE_LABEL[dice]}{teams ? ' · 2v2' : ''}</button>
        <div className="tiles">
          <button className="tile" onClick={() => setSheet('create')}>
            <Art from={THEME.assets.lobbyArt} frame="create_room" className="tile-art"><span className="tile-art glyph-art"><Glyph name="plus" /></span></Art>
            Tạo phòng
          </button>
          <button className="tile" onClick={() => setSheet('join')}>
            <Art from={THEME.assets.lobbyArt} frame="join_room" className="tile-art"><span className="tile-art glyph-art"><Glyph name="exit" /></span></Art>
            Vào phòng
          </button>
        </div>
        <div className="pair">
          <button className="btn" onClick={() => setSheet('characters')}><Glyph name="profile" /> Nhân vật</button>
          <button className="btn" onClick={() => setSheet('guide')}><Glyph name="rules" /> Hướng dẫn</button>
        </div>
      </div>

      {sheets}
    </div>
    </Looks.Provider>
  );
}

function Join({ busy, onJoin, onCreate, onClose }: { busy: boolean; onJoin: (payload: object) => void; onCreate: () => void; onClose: () => void }) {
  const [code, setCode] = useState('');
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const load = useCallback(async () => {
    const r = await emit('room:list', {});
    setRooms((old) => (r.ok ? r.rooms : old ?? []));
  }, []);
  useEffect(() => { void load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  return (
    <Modal title="Vào phòng" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (code.length >= 4) onJoin({ inviteCode: code }); }}>
        <label>Mã mời
          <span className="row">
            <input className="code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} placeholder="ABC123" spellCheck={false} />
            <button className="btn primary" disabled={busy || code.length < 4}>Vào</button>
          </span>
        </label>
      </form>
      <div className="row between"><h3>Phòng đang mở</h3><button className="btn small" onClick={load}><Glyph name="refresh" /> Làm mới</button></div>
      {rooms === null && <p className="muted">Đang tải…</p>}
      {rooms?.length === 0 && <p className="muted">Chưa có phòng công khai nào.</p>}
      <ul className="rooms">
        {rooms?.map((r) => (
          <li key={r.roomId}>
            <div><b>{r.name}</b><div className="muted">{PRESET_LABEL[r.rulePreset]} · {DICE_LABEL[r.dice]} · {r.players}/{r.maxPlayers} người</div></div>
            <button className="btn" disabled={busy} onClick={() => onJoin({ roomId: r.roomId })}>Vào</button>
          </li>
        ))}
      </ul>
      <button className="btn primary big" onClick={onCreate}><Glyph name="plus" /> Tạo phòng mới</button>
    </Modal>
  );
}
