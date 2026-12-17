import { useState } from 'react';
import { api } from '../net';
import { useGame } from '../store';
import { Modal, useCopy } from '../ui';

/** Hiện mã khôi phục đúng một lần; bắt người chơi xác nhận đã lưu bằng cách nhập 4 ký tự cuối (mục 17). */
export function RecoveryModal() {
  const code = useGame((s) => s.pendingRecovery);
  const [copied, copy] = useCopy();
  const [last4, setLast4] = useState('');
  const [err, setErr] = useState('');
  if (!code) return null;

  const download = () => {
    const blob = new Blob([`Cờ Cá Ngựa Online — mã khôi phục\n\n${code}\n\nGiữ mã này ở nơi an toàn. Ai có mã đều vào được hồ sơ của bạn.\n`], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ma-khoi-phuc-co-ca-ngua.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const confirm = async () => {
    const r = await api('POST', '/api/recovery/confirm', { last4 });
    if (r.ok) useGame.setState({ pendingRecovery: null, profile: r.profile }); else setErr(r.message ?? 'Chưa đúng');
  };
  const later = () => useGame.setState({ pendingRecovery: null });

  return (
    <Modal title="Lưu mã khôi phục của bạn">
      <p>Đây là chìa khóa duy nhất để lấy lại hồ sơ khi đổi máy hoặc xóa dữ liệu trình duyệt. Mã chỉ hiện <b>một lần</b>.</p>
      <div className="code-box" aria-label="Mã khôi phục">{code}</div>
      <div className="row">
        <button className="btn" onClick={() => copy(code)}>{copied ? 'Đã chép ✓' : 'Sao chép'}</button>
        <button className="btn" onClick={download}>Tải về (.txt)</button>
      </div>
      <label>Gõ 4 ký tự cuối để xác nhận đã lưu<input value={last4} maxLength={4} onChange={(e) => setLast4(e.target.value)} autoCapitalize="characters" spellCheck={false} /></label>
      {err && <p className="err">{err}</p>}
      <div className="row">
        <button className="btn primary" disabled={last4.length < 4} onClick={confirm}>Tôi đã lưu</button>
        <button className="btn link" onClick={later}>Để sau</button>
      </div>
    </Modal>
  );
}
