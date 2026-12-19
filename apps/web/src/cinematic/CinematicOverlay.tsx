// CinematicOverlay: sáu lớp độc lập (làm tối · nền nguyên tố · đường tốc độ · chân dung · chữ · hạt & va chạm).
// Chỉ vẽ; kết quả chơi không phụ thuộc vào overlay. Giải phóng canvas và vòng lặp ngay khi cảnh kết thúc.
import { useEffect, useRef } from 'react';
import { CHARACTERS } from '@ccn/engine';
import { useAtlas, useImage, type Atlas } from '../assets';
import { useGame } from '../store';
import { THEME } from '../theme';
import { Portrait } from '../ui';
import { ParticleManager } from './particles';
import { prefersReducedMotion } from './settings';
import { useCinematic } from './manager';

/** Đặt một khung của atlas lấp đầy phần tử, bằng phần trăm nên không phụ thuộc kích thước hiển thị. */
function frameStyle(atlas: Atlas, name: string) {
  const f = atlas.frames[name];
  if (!f) return null;
  const at = (pos: number, len: number, total: number) => (total === len ? 0 : (pos / (total - len)) * 100);
  return { image: `url(${atlas.url})`, size: `${(atlas.width / f.w) * 100}% ${(atlas.height / f.h) * 100}%`, position: `${at(f.x, f.w, atlas.width)}% ${at(f.y, f.h, atlas.height)}%` };
}
/** Atlas trắng một màu được tô bằng màu nguyên tố qua mask. */
const maskStyle = (s: { image: string; size: string; position: string }): React.CSSProperties => ({ maskImage: s.image, maskSize: s.size, maskPosition: s.position, WebkitMaskImage: s.image, WebkitMaskSize: s.size, WebkitMaskPosition: s.position });

export function CinematicOverlay() {
  const run = useCinematic((s) => s.run);
  const skip = useCinematic((s) => s.skip);
  if (!run) return null;
  return <Scene key={run.id} skip={skip} />;
}

function Scene({ skip }: { skip: () => void }) {
  const run = useCinematic((s) => s.run)!;
  const canvas = useRef<HTMLCanvasElement>(null);
  const pm = useRef<ParticleManager | null>(null);
  const lastImpact = useRef(0);
  const lowQuality = useGame((s) => s.lowQuality);
  const { def } = run;
  const cutin = useImage(CHARACTERS[run.characterId].assets.cutin);
  const pose = useImage(CHARACTERS[run.characterId].assets.cutinPose);
  const art = pose ?? cutin;
  const bgAtlas = useAtlas(THEME.assets.cutinBgAtlas);
  const titleAtlas = useAtlas(THEME.assets.cutinTitleAtlas);
  const impactAtlas = useAtlas(THEME.assets.cutinImpactAtlas);
  const bg = bgAtlas && frameStyle(bgAtlas, run.characterId);
  const ribbon = titleAtlas && frameStyle(titleAtlas, run.characterId);
  const hit = impactAtlas && frameStyle(impactAtlas, `${run.characterId}_0`);
  // khung 0 của hàng: chỉ lấy vị trí dọc, CSS chạy ngang qua 8 khung
  const hitRow = hit?.position.split(' ')[1];
  const reduced = prefersReducedMotion();
  const dur = (i: number) => def.timeline[i] * run.scale;

  // vòng lặp hạt: chạy khi cảnh còn, tự giảm số hạt nếu khung hình chậm
  useEffect(() => {
    const el = canvas.current; if (!el) return;
    const m = new ParticleManager(el, def.colors, def.particles);
    m.quality = reduced ? 0.3 : lowQuality ? 0.5 : run.mode === 'quick' ? 0.7 : 1;
    m.resize();
    pm.current = m;
    let raf = 0, last = performance.now(), slow = 0;
    const onResize = () => m.resize();
    window.addEventListener('resize', onResize);
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (dt > 0.026) { if (++slow > 12 && m.quality > 0.3) { m.quality = Math.max(0.3, m.quality * 0.7); slow = 0; } } else slow = Math.max(0, slow - 1);
      const cur = useCinematic.getState().run;
      if (cur && cur.phase >= 1 && cur.phase <= 3) m.stream(m.w < 600 ? m.w * 0.26 : Math.min(m.w * 0.24, 300), m.h * 0.52, cur.phase === 2 ? 4 : 2); // hạt nguyên tố quanh dáng nhân vật
      m.update(dt); m.draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); m.clear(); pm.current = null; };
  }, [def, reduced, lowQuality, run.mode]);

  // va chạm: bắn hạt đúng lúc máy chủ đã xác nhận và tới mốc tung chiêu
  useEffect(() => {
    if (run.impacts > lastImpact.current) { lastImpact.current = run.impacts; pm.current?.impact(run.points); }
  }, [run.impacts, run.points]);

  const style = {
    ['--p' as any]: def.colors.primary, ['--s' as any]: def.colors.secondary, ['--a' as any]: def.colors.accent,
    ['--d0' as any]: `${dur(0)}ms`, ['--d1' as any]: `${dur(1)}ms`, ['--d4' as any]: `${dur(4)}ms`, ['--total' as any]: `${def.timeline.reduce((a, b) => a + b, 0) * run.scale}ms`,
  } as React.CSSProperties;
  const dice = run.dice;
  return (
    <div className={`cin ph${run.phase} el-${def.element} ${reduced ? 'calm' : ''}`} style={style} role="status" aria-live="polite" aria-label={`${run.ownerName} dùng ${def.title}`} onClick={skip}>
      <div className="cin-dim" />
      <div className="cin-band">
        <div className={`cin-bg bg-${def.background}`}>
          {bg && <i className="cin-art" style={{ backgroundImage: bg.image, backgroundSize: bg.size, backgroundPosition: bg.position }} />}
        </div>
        <div className="cin-type">
          <b className="cin-title">{def.title}</b>
          {ribbon && <i className="cin-ribbon" aria-hidden style={maskStyle(ribbon)} />}
          <span className="cin-skill">{run.skillName}</span>
        </div>
      </div>
      <div className={`cin-lines lines-${def.speedLines}`} />
      <div className="cin-stage">
        <div className="cin-aura" aria-hidden><i /><i /><i /></div>
        <div className="cin-portrait">
          {art ? <img src={art} alt="" draggable={false} /> : <Portrait id={run.characterId} size={220} />}
        </div>
        {def.showDice && (
          <div className="cin-dice" aria-hidden>
            {dice?.from?.map((v, i) => <i key={`f${i}`} className="die old">{v}</i>)}
            {dice?.to ? dice.to.map((v, i) => <i key={`t${i}`} className="die new">{v}</i>) : <i className="die new">?</i>}
          </div>
        )}
      </div>
      <canvas ref={canvas} className="cin-fx" />
      {hit && run.impacts > 0 && (run.points.length ? run.points.slice(0, 4) : [null]).map((pt, i) => (
        <div key={i} className={`cin-hit ${pt ? 'at' : ''}`} aria-hidden style={pt ? { left: pt.x, top: pt.y } : undefined}>
          <i style={{ ...maskStyle(hit), ['--row' as any]: hitRow, animationDuration: `${Math.max(260, dur(3) * 0.8)}ms, 120ms`, animationDelay: `0ms, ${Math.max(260, dur(3) * 0.8)}ms` }} />
        </div>
      ))}
      <button className="cin-skip" onClick={(e) => { e.stopPropagation(); skip(); }}>Bỏ qua</button>
    </div>
  );
}
