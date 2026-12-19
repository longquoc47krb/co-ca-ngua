// CinematicOverlay: sáu lớp độc lập (làm tối · nền nguyên tố · đường tốc độ · chân dung · chữ · hạt & va chạm).
// Chỉ vẽ; kết quả chơi không phụ thuộc vào overlay. Giải phóng canvas và vòng lặp ngay khi cảnh kết thúc.
import { useEffect, useRef } from 'react';
import { CHARACTERS } from '@ccn/engine';
import { useImage } from '../assets';
import { useGame } from '../store';
import { Portrait } from '../ui';
import { ParticleManager } from './particles';
import { prefersReducedMotion } from './settings';
import { useCinematic } from './manager';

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
  const art = useImage(CHARACTERS[run.characterId].assets.cutin);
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
      if (cur?.phase === 2) m.stream(m.w * 0.5, m.h * 0.5, 3);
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
        <div className={`cin-bg bg-${def.background}`} />
        <div className="cin-type">
          <span className="cin-who">{CHARACTERS[run.characterId].name} · {run.ownerName}</span>
          <b className="cin-title">{def.title}</b>
          <span className="cin-skill">{run.skillName}</span>
          {run.text && <span className="cin-text">{run.text}</span>}
        </div>
      </div>
      <div className={`cin-lines lines-${def.speedLines}`} />
      <div className="cin-stage">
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
      <button className="cin-skip" onClick={(e) => { e.stopPropagation(); skip(); }}>Bỏ qua</button>
    </div>
  );
}
