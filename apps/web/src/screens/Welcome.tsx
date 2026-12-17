import { useState } from 'react';
import { createGuest, recoverWithCode, recoverWithPassword } from '../session';
import { useImage } from '../assets';
import { THEME } from '../theme';
import { useGame } from '../store';
import { Modal } from '../ui';

export function Welcome() {
  const logo = useImage(THEME.assets.logo);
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
    <div className="welcome">
      <div className="hero">
        {logo ? <h1><img className="wordmark" src={logo} alt="Cờ Cá Ngựa Online" /></h1> : (
          <>
            <div className="logo" aria-hidden>🐴</div>
            <h1>Cờ Cá Ngựa Online</h1>
          </>
        )}
        <p>Xúc xắc quen thuộc, bàn cờ 3D, chơi với bạn bè hoặc với máy. Không cần đăng ký.</p>
        <button className="btn primary big" onClick={guest} disabled={busy}>{busy ? 'Đang tạo hồ sơ…' : 'Chơi ngay'}</button>
        <button className="btn" onClick={() => useGame.getState().set({ localSetup: true })}>Chơi offline (với máy hoặc chung máy)</button>
        <button className="btn link" onClick={() => { setRecover(true); setErr(''); }}>Tôi đã có hồ sơ — khôi phục</button>
        {err && !recover && <p className="err">{err}</p>}
      </div>
      {recover && (
        <Modal title="Khôi phục hồ sơ" onClose={() => setRecover(false)}>
          <div className="tabs">
            <button className={mode === 'code' ? 'on' : ''} onClick={() => setMode('code')}>Bằng mã khôi phục</button>
            <button className={mode === 'password' ? 'on' : ''} onClick={() => setMode('password')}>Bằng mật khẩu dự phòng</button>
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
          {err && <p className="err">{err}</p>}
          <button className="btn primary" disabled={busy} onClick={doRecover}>Khôi phục</button>
        </Modal>
      )}
    </div>
  );
}
