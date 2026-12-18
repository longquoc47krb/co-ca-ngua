import { useCallback, useEffect, useState } from 'react';
import { seatLooks } from '@ccn/engine';
import { HorseArt } from '../HorseArt';
import { Looks } from '../looks';
import { api } from '../net';
import { setMyOutfit, useMyOutfit } from '../outfit';
import { logout } from '../session';
import { SEAT_NAME, THEME } from '../theme';
import { useGame } from '../store';
import { Glyph, Modal, PRESET_LABEL, useCopy } from '../ui';
import { Wardrobe } from '../Wardrobe';

interface SessionRow { id: string; deviceLabel: string; lastSeen: number; current: boolean }
interface HistRow { matchId: string; endedAt: number; rulePreset: 'chuan-viet' | 'nhanh'; players: { seat: number; name: string; bot: boolean; userId?: string }[]; ranking: number[]; turns: number }
const TABS = { profile: 'Hồ sơ', history: 'Lịch sử', account: 'Tài khoản' } as const;

export function Profile() {
  const profile = useGame((s) => s.profile)!;
  const [tab, setTab] = useState<keyof typeof TABS>('profile');
  const [name, setName] = useState(profile.displayName);
  const [msg, setMsg] = useState('');
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [history, setHistory] = useState<HistRow[]>([]);
  const [reauth, setReauth] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newCode, setNewCode] = useState<string | null>(null);
  const [wardrobe, setWardrobe] = useState(false);
  const [copied, copy] = useCopy();
  const outfit = useMyOutfit((s) => s.outfit);
  const close = () => useGame.getState().setUi({ profileOpen: false });

  const load = useCallback(async () => {
    const [s, h] = await Promise.all([api('GET', '/api/account/sessions'), api('GET', '/api/history')]);
    if (s.ok) setSessions(s.sessions);
    if (h.ok) setHistory(h.matches);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const reauthBody = () => (/^[0-9A-Za-z]{4}(-?[0-9A-Za-z]{4}){3}$/.test(reauth.trim()) ? { recoveryCode: reauth.trim() } : { password: reauth });
  const saveName = async () => { const r = await api('PUT', '/api/account/name', { displayName: name }); if (r.ok) { useGame.setState({ profile: r.profile }); setMsg('Đã đổi tên'); } else setMsg(r.message ?? 'Lỗi'); };
  const rotate = async () => { const r = await api('POST', '/api/recovery/rotate', { reauth: reauthBody() }); if (r.ok) { setNewCode(r.recoveryCode); useGame.setState({ profile: r.profile }); setMsg(''); } else setMsg(r.message ?? 'Lỗi'); };
  const confirmSaved = async () => { if (!newCode) return; const r = await api('POST', '/api/recovery/confirm', { last4: newCode.replace(/-/g, '').slice(-4) }); if (r.ok) { useGame.setState({ profile: r.profile }); setNewCode(null); setMsg('Đã xác nhận lưu mã'); } };
  const setPassword = async (clear = false) => {
    const r = await api('PUT', '/api/account/password', { newPassword: clear ? null : newPw, reauth: reauthBody() });
    if (r.ok) { useGame.setState({ profile: r.profile }); setNewPw(''); setMsg(clear ? 'Đã xóa mật khẩu dự phòng' : 'Đã lưu mật khẩu dự phòng'); } else setMsg(r.message ?? 'Lỗi (mật khẩu ≥ 8 ký tự)');
  };
  const kill = async (id: string) => { await api('DELETE', `/api/account/sessions/${id}`); void load(); };

  return (
    <Looks.Provider value={seatLooks(THEME, [{ seat: 0, outfit }])}>
    <Modal title="Hồ sơ" onClose={close} className="sheet profile">
      <div className="tabs" role="tablist">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((k) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setMsg(''); }}>{TABS[k]}</button>)}
      </div>

      {tab === 'profile' && (
        <>
          <div className="preview"><HorseArt value={outfit} size={256} /></div>
          <label>Tên hiển thị<span className="row"><input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /><button className="btn" onClick={saveName}><Glyph name="edit" /> Lưu</button></span></label>
          <p className="caption">{profile.publicId}</p>
          <dl className="card stats-grid">
            <div><dd>{profile.stats.games}</dd><dt>Trận</dt></div>
            <div><dd>{profile.stats.wins}</dd><dt>Thắng</dt></div>
            <div><dd>{profile.stats.captures}</dd><dt>Đá quân</dt></div>
          </dl>
          <button className="btn xl" onClick={() => setWardrobe(true)}><Glyph name="shirt" /> Đổi áo</button>
        </>
      )}

      {tab === 'history' && (
        <>
          {history.length === 0 && <p className="muted">Chưa có trận nào.</p>}
          <ul className="plain">
            {history.map((h) => {
              const me = h.players.find((p) => p.userId !== undefined && p.name === profile.displayName) ?? h.players.find((p) => !p.bot);
              const rank = me ? h.ranking.indexOf(me.seat) + 1 : 0;
              return (
                <li key={h.matchId}>
                  <b>{rank ? `Hạng ${rank}` : '—'}</b> · {PRESET_LABEL[h.rulePreset]} · {h.players.length} người · {h.turns} lượt
                  <div className="muted">{new Date(h.endedAt).toLocaleString('vi-VN')} · thắng: {h.players.find((p) => p.seat === h.ranking[0])?.name ?? SEAT_NAME[h.ranking[0]]}</div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {tab === 'account' && (
        <>
          <h3>Khôi phục hồ sơ</h3>
          <p className="hint">Mã khôi phục {profile.recoveryConfirmed ? <b>đã xác nhận lưu</b> : <b className="warn">chưa xác nhận</b>} (kết thúc …{profile.recoveryLast4}). Mật khẩu dự phòng: {profile.hasPassword ? 'đã đặt' : 'chưa đặt'}.</p>
          <label>Xác thực lại (mã khôi phục hiện tại hoặc mật khẩu dự phòng)<input type="password" value={reauth} onChange={(e) => setReauth(e.target.value)} autoComplete="off" /></label>
          <p className="hint">Tạo mã mới sẽ vô hiệu mã cũ ngay lập tức.</p>
          <button className="btn" disabled={!reauth} onClick={rotate}>Tạo mã mới</button>
          {newCode && (
            <div className="newcode">
              <div className="code-box">{newCode}</div>
              <div className="row"><button className="btn" onClick={() => copy(newCode)}>{copied ? 'Đã chép' : 'Sao chép'}</button><button className="btn primary" onClick={confirmSaved}>Tôi đã lưu mã này</button></div>
              <p className="hint">Mã cũ đã bị vô hiệu.</p>
            </div>
          )}
          <label>Mật khẩu dự phòng mới (≥ 8 ký tự)<input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" /></label>
          <div className="row wrap">
            <button className="btn" disabled={!reauth || newPw.length < 8} onClick={() => setPassword(false)}>Lưu mật khẩu</button>
            {profile.hasPassword && <button className="btn" disabled={!reauth} onClick={() => setPassword(true)}>Xóa mật khẩu</button>}
          </div>
          <h3>Thiết bị đang đăng nhập</h3>
          <ul className="plain">
            {sessions.map((s) => (
              <li key={s.id} className="row between">
                <span>{s.deviceLabel}{s.current && <span className="tag">Máy này</span>}<span className="muted"> · {new Date(s.lastSeen).toLocaleString('vi-VN')}</span></span>
                {!s.current && <button className="btn small" onClick={() => kill(s.id)}>Đăng xuất</button>}
              </li>
            ))}
          </ul>
          <div className="row wrap">
            <button className="btn" onClick={() => logout(false)}>Đăng xuất máy này</button>
            <button className="btn danger" onClick={() => logout(true)}>Đăng xuất mọi thiết bị</button>
          </div>
        </>
      )}
      {msg && <p className="info" role="status">{msg}</p>}
    </Modal>
    {wardrobe && <Wardrobe title="Ngựa của bạn" seat={0} value={outfit} onClose={() => setWardrobe(false)} onConfirm={(id) => { setMyOutfit(id); }} />}
    </Looks.Provider>
  );
}
