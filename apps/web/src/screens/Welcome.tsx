import { useState, type ReactNode } from 'react';
import { createGuest, recoverWithCode, recoverWithPassword } from '../session';
import { useImage } from '../assets';
import { HorseArt } from '../HorseArt';
import { savedOutfit } from '../outfit';
import { THEME } from '../theme';
import { useGame } from '../store';
import { Art, Modal, SoundButton } from '../ui';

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

export function Welcome() {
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

  return (
    <div className="lobby welcome">
      <header className="lobby-head"><span className="grow" /><SoundButton /></header>
      <div className="lobby-show">
        <Wordmark />
        {/* chưa chọn áo thì dùng tranh chào; đã chọn thì hiện đúng ngựa của mình */}
        {savedOutfit(0) ? <Stage outfit={savedOutfit(0)} /> : (
          <Art from={THEME.assets.lobbyArt} frame="welcome" className="welcome-art"><Stage outfit="" /></Art>
        )}
      </div>
      <div className="lobby-actions">
        <button className="btn primary huge" onClick={guest} disabled={busy}>{busy ? 'Đang tạo hồ sơ…' : 'Chơi online'}</button>
        <button className="btn xl" onClick={() => useGame.getState().set({ localSetup: true })}>Chơi offline</button>
        <button className="btn" onClick={() => { setRecover(true); setErr(''); }}>Khôi phục hồ sơ</button>
        {err && !recover && <p className="err" role="alert">{err}</p>}
        <p className="caption">Không cần đăng ký. Chơi offline không cần mạng.</p>
      </div>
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
    </div>
  );
}
