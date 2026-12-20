import { useState, type ReactNode } from 'react';
import { createGuest, recoverWithCode, recoverWithPassword } from '../session';
import { useAtlas, useImage } from '../assets';
import { HorseArt } from '../HorseArt';
import { Guide } from '../Guide';
import { savedOutfit } from '../outfit';
import { ResumeButton } from '../ResumeButton';
import { THEME } from '../theme';
import { useGame } from '../store';
import { Art, Modal, SettingsModal, SoundButton, Glyph } from '../ui';

export function Stage({ outfit, children }: { outfit: string; children?: ReactNode }) {
  return (
    <div className="stage">
      <span className="stage-art">
        <HorseArt value={outfit} size={384} />
        <span className="table" />
      </span>
      {children}
    </div>
  );
}

export function Wordmark() {
  const logo = useImage(THEME.assets.logo);
  return logo ? <h1 className="logo"><img className="wordmark" src={logo} alt="Cờ Cá Ngựa Online" /></h1> : <h1 className="logo text">Cờ Cá Ngựa Online</h1>;
}

/** Đủ asset "Nông trại tuổi thơ" thì dùng bố cục mới; thiếu hoặc lỗi thì giữ giao diện cũ. */
export function Welcome() {
  const meadow = useFarm();
  return meadow ? <FarmWelcome meadow={meadow} /> : <ClassicWelcome />;
}

const FARM_FRAMES = ['sign', 'horse', 'mat', 'chick', 'sparrow', 'dice', 'butterfly', 'online', 'offline', 'recover', 'sound', 'settings'];
/** Ảnh đồng cỏ khi đủ bộ asset "Nông trại tuổi thơ", ngược lại null. */
export function useFarm(): string | null {
  const meadow = useImage(THEME.assets.welcomeBackground);
  const farm = useAtlas(THEME.assets.welcomeArt);
  return meadow && farm && FARM_FRAMES.every((f) => farm.frames[f]) ? meadow : null;
}

/** Chiếu cói và ngựa đang chọn; `full` thêm xúc xắc và bướm của màn chào. */
export function FarmStage({ outfit, full, children }: { outfit: string; full?: boolean; children?: ReactNode }) {
  return (
    <div className="wf-stage">
      <span className="wf-scene" aria-hidden>
        <Art from={THEME.assets.welcomeArt} frame="mat" className="wf-mat" />
        <span className="wf-horse">
          {outfit ? <HorseArt value={outfit} size={384} /> : <Art from={THEME.assets.welcomeArt} frame="horse" className="wf-horse-art" />}
        </span>
        {full && <Art from={THEME.assets.welcomeArt} frame="dice" className="wf-dice" />}
        <Art from={THEME.assets.welcomeArt} frame="chick" className="wf-chick" />
        {full && <Art from={THEME.assets.welcomeArt} frame="butterfly" className="wf-butterfly" />}
      </span>
      {children}
    </div>
  );
}

function useWelcomeActions() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [recover, setRecover] = useState(false);
  const [mode, setMode] = useState<'code' | 'password'>('code');
  const [code, setCode] = useState('');
  const [pid, setPid] = useState('');
  const [pw, setPw] = useState('');

  const guest = async () => { setBusy(true); setErr(''); const e = await createGuest(); setBusy(false); if (e) setErr(e); };
  const doRecover = async () => {
    setBusy(true); setErr('');
    const e = mode === 'code' ? await recoverWithCode(code) : await recoverWithPassword(pid, pw);
    setBusy(false); if (e) setErr(e);
  };

  return { busy, err, setErr, recover, setRecover, mode, setMode, code, setCode, pid, setPid, pw, setPw, guest, doRecover };
}

function RecoverModal({ w }: { w: ReturnType<typeof useWelcomeActions> }) {
  const { busy, err, recover, setRecover, mode, setMode, code, setCode, pid, setPid, pw, setPw, doRecover } = w;
  return (
    <>
    {recover && (
      <Modal title="Khôi phục hồ sơ" onClose={() => setRecover(false)}>
        <div className="tabs">
          <button className={mode === 'code' ? 'on' : ''} aria-pressed={mode === 'code'} onClick={() => setMode('code')}>Bằng mã khôi phục</button>
          <button className={mode === 'password' ? 'on' : ''} aria-pressed={mode === 'password'} onClick={() => setMode('password')}>Bằng mật khẩu dự phòng</button>
        </div>
        {mode === 'code' ? (
          <label>Mã khôi phục<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" autoCapitalize="characters" spellCheck={false} /></label>
        ) : (
          <>
            <label>Mã hồ sơ<input value={pid} onChange={(e) => setPid(e.target.value)} placeholder="CN-XXXXXX" autoCapitalize="characters" /></label>
            <label>Mật khẩu dự phòng<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
            <p className="hint">Đăng nhập bằng mật khẩu sẽ tạo mã khôi phục mới và vô hiệu mã cũ.</p>
          </>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary big" disabled={busy} onClick={doRecover}>{busy ? 'Đang khôi phục…' : 'Khôi phục'}</button>
      </Modal>
    )}
    </>
  );
}

function HelpButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn pill help-open" onClick={() => setOpen(true)}><Glyph name="rules" /> Hướng dẫn</button>
      {open && <Guide onClose={() => setOpen(false)} />}
    </>
  );
}

function ClassicWelcome() {
  const w = useWelcomeActions();
  const { busy, err, setErr, recover, setRecover, guest } = w;
  return (
    <div className="lobby welcome">
      <header className="lobby-head"><span className="grow" /><HelpButton /><SoundButton /></header>
      <div className="lobby-show">
        <Wordmark />
        {/* chưa chọn áo thì dùng tranh chào; đã chọn thì hiện đúng ngựa của mình */}
        {savedOutfit(0) ? <Stage outfit={savedOutfit(0)} /> : (
          <Art from={THEME.assets.lobbyArt} frame="welcome" className="welcome-art"><Stage outfit="" /></Art>
        )}
      </div>
      <div className="lobby-actions">
        <button className="btn primary huge" onClick={guest} disabled={busy}>{busy ? 'Đang tạo hồ sơ…' : 'Chơi online'}</button>
        <ResumeButton />
        <button className="btn xl" onClick={() => useGame.getState().set({ localSetup: true })}>Chơi với máy</button>
        <button className="btn" onClick={() => { setRecover(true); setErr(''); }}>Khôi phục hồ sơ</button>
        {err && !recover && <p className="err" role="alert">{err}</p>}
        <p className="caption">Không cần đăng ký. Chơi offline không cần mạng.</p>
      </div>
      <RecoverModal w={w} />
    </div>
  );
}

function FarmWelcome({ meadow }: { meadow: string }) {
  const w = useWelcomeActions();
  const { busy, err, setErr, recover, setRecover, guest } = w;
  const sound = useGame((st) => st.ui.sound);
  const [settings, setSettings] = useState(false);
  const outfit = savedOutfit(0);
  return (
    <div className="wf" style={{ ['--wf-meadow' as any]: `url(${meadow})` }}>
      <span className="wf-spark a" aria-hidden /><span className="wf-spark b" aria-hidden /><span className="wf-spark c" aria-hidden />
      <nav className="wf-tools" aria-label="Âm thanh và cài đặt">
        <HelpButton />
        <button type="button" className={`wf-tool ${sound ? '' : 'muted'}`} aria-pressed={!sound} aria-label={sound ? 'Tắt âm thanh' : 'Bật âm thanh'} title={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
          onClick={() => useGame.getState().setUi({ sound: !sound })} onContextMenu={(e) => { e.preventDefault(); setSettings(true); }}>
          <Art from={THEME.assets.welcomeArt} frame="sound" className="wf-tool-art"><span aria-hidden>{sound ? '♪' : '✕'}</span></Art>
          {!sound && <i className="wf-mute" aria-hidden />}
        </button>
        <button type="button" className="wf-tool" aria-label="Chỉnh âm lượng và chuyển động" title="Chỉnh âm lượng và chuyển động" onClick={() => setSettings(true)}>
          <Art from={THEME.assets.welcomeArt} frame="settings" className="wf-tool-art"><span aria-hidden>⚙</span></Art>
        </button>
      </nav>
      <div className="wf-grid">
        <section className="wf-left">
          <div className="wf-logo"><Wordmark /></div>
          <FarmStage outfit={outfit} full />
        </section>
        <section className="wf-right">
          <div className="wf-menu">
            <Art from={THEME.assets.welcomeArt} frame="sign" className="wf-sign" />
            <Art from={THEME.assets.welcomeArt} frame="sparrow" className="wf-sparrow" />
            <div className="wf-actions">
              <button type="button" className="wf-btn primary" onClick={guest} disabled={busy}>
                <Art from={THEME.assets.welcomeArt} frame="online" className="wf-ico" />{busy ? 'Đang tạo hồ sơ…' : 'Chơi online'}
              </button>
              <ResumeButton className="wf-btn cream" />
              <button type="button" className="wf-btn cream" onClick={() => useGame.getState().set({ localSetup: true })}>
                <Art from={THEME.assets.welcomeArt} frame="offline" className="wf-ico" />Chơi với máy
              </button>
              <button type="button" className="wf-btn wood" onClick={() => { setRecover(true); setErr(''); }}>
                <Art from={THEME.assets.welcomeArt} frame="recover" className="wf-ico" />Khôi phục hồ sơ
              </button>
              <small className="wf-caption">Không cần đăng ký. Chơi offline không cần mạng.</small>
            </div>
            {err && !recover && <p className="wf-err" role="alert">{err}</p>}
          </div>
        </section>
      </div>
      <RecoverModal w={w} />
      {settings && <SettingsModal onClose={() => setSettings(false)} />}
    </div>
  );
}
