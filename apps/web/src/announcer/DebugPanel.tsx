// Chỉ có trong bản phát triển (App nạp khi import.meta.env.DEV): xem trước mọi lời bình mà không cần chơi. Phím F4 hoặc ?announcer.
import { ANNOUNCE_FX, ANNOUNCE_IDS, ANNOUNCER, comboId, type AnnounceId } from '@ccn/engine';
import { useEffect, useState } from 'react';
import { Announcer } from './Announcer';
import { preloadLayers, setFixture } from './art';
import { fxOf, tuning } from './timeline';
import { sourceFixture } from './fixture';
import { preloadAnnouncer, reset, submit } from './manager';

let n = 0;
/** lần thử gần nhất, để chỉnh núm là phát lại ngay */
let replay: (() => void) | null = null;
const send = (ids: AnnounceId[], streak?: number) => submit({ key: `debug:${++n}`, ids, seat: 0, name: 'Người thử', streak });
const streakOf = (id: AnnounceId) => [2, 3, 4, 5, 6, 7, 8].find((k) => comboId(k) === id);

export default function AnnouncerDebug({ inMatch }: { inMatch: boolean }) {
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).has('announcer'));
  const [source, setSource] = useState(true);
  const [knobs, setKnobs] = useState({ speed: 1, density: 1, durationMs: 0 });
  const [picked, setPicked] = useState<AnnounceId>('first_kick');
  const [fx, setFx] = useState(() => fxOf('first_kick'));
  const set = (k: keyof typeof knobs, v: number) => { tuning[k] = v; setKnobs((s) => ({ ...s, [k]: v })); replay?.(); };
  const play = (id: AnnounceId) => {
    setPicked(id); setFx(fxOf(id));
    replay = () => { reset(); send([id], streakOf(id)); };
    replay();
  };
  // gói runtime có trong manifest thì luôn được ưu tiên; nguồn tạm chỉ lấp chỗ thiếu
  useEffect(() => {
    setFixture(source ? sourceFixture : null);
    if (open) preloadLayers([...ANNOUNCE_IDS]);
  }, [source, open]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code === 'F4') { e.preventDefault(); setOpen((v) => !v); } };
    window.addEventListener('keydown', key);
    void preloadAnnouncer();
    return () => window.removeEventListener('keydown', key);
  }, []);
  if (!open) return null;
  const chain = () => [2, 3, 4].forEach((k, i) => setTimeout(() => send(i ? [comboId(k)!] : [comboId(k)!, 'first_kick', 'revenge'], k), i * 350));
  return (
    <>
      {!inMatch && <Announcer />}
      <aside className="ann-debug" aria-label="Thử lời bình">
        <b>Announcer (dev)</b>
        <label><input type="checkbox" checked={source} onChange={(e) => setSource(e.target.checked)} /> lớp nguồn A27</label>
        {ANNOUNCE_IDS.map((id) => <button key={id} type="button" style={{ borderColor: ANNOUNCER.events[id].color }} onClick={() => play(id)}>{id}</button>)}
        <label>tốc độ ×{knobs.speed} <input type="range" min={0.25} max={2} step={0.25} value={knobs.speed} onChange={(e) => set('speed', +e.target.value)} /></label>
        <label>mật độ hạt ×{knobs.density} <input type="range" min={0} max={2} step={0.25} value={knobs.density} onChange={(e) => set('density', +e.target.value)} /></label>
        <label>thời gian {knobs.durationMs ? `${knobs.durationMs} ms` : 'theo cấu hình'} <input type="range" min={0} max={8000} step={500} value={knobs.durationMs} onChange={(e) => set('durationMs', +e.target.value)} /></label>
        <label>preset của {picked}{' '}
          <select value={fx} onChange={(e) => { const v = e.target.value as typeof fx; tuning.fx[picked] = v; setFx(v); replay?.(); }}>
            {['combo', ...ANNOUNCE_FX].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <button type="button" onClick={chain}>chuỗi 2→4</button>
        <button type="button" onClick={reset}>xóa hàng đợi</button>
      </aside>
    </>
  );
}
