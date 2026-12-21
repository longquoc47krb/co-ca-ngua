// Băng lời bình ở phía trên bàn cờ. Không nhận chuột, không giữ lượt chơi.
import { atlasCss } from '@ccn/assets';
import { ANNOUNCER } from '@ccn/engine';
import { useEffect, useMemo, useRef } from 'react';
import { assets, assetsReady, atlas, useAtlas } from '../assets';
import { prefersReducedMotion } from '../cinematic/settings';
import { peekLayers, preloadLayers } from './art';
import { Layered, nameOffset } from './Layered';
import { useAnnouncer } from './manager';
import { isUpgrade } from './queue';
import { fxOf, timeline, tuning } from './timeline';
import { runParticles } from './particles';

/** Atlas tùy chọn của Codex: chưa giao thì không tải, không cảnh báo, dùng bản vẽ bằng CSS. */
function useOptionalAtlas(id: string) {
  return useAtlas(assets.get(id) ? id : '');
}

export function Announcer() {
  const a = useAnnouncer((s) => s.current);
  const ms = useAnnouncer((s) => s.ms);
  const banners = useOptionalAtlas(ANNOUNCER.assets.banners);
  const emblems = useOptionalAtlas(ANNOUNCER.assets.emblems);
  const canvas = useRef<HTMLCanvasElement>(null);
  const def = a ? ANNOUNCER.events[a.main] : null;
  // chọn bản vẽ một lần cho mỗi lần hiện: lớp tải xong muộn chỉ dùng cho lần sau
  const layers = useMemo(() => (a ? peekLayers(a.main) : null), [a?.key, a?.main]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (a && !layers) preloadLayers([a.main]); }, [a?.main, layers]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!a || !def || prefersReducedMotion()) return;
    let stop = () => {};
    let live = true;
    const run = async () => {
      await assetsReady();
      const art = assets.get(ANNOUNCER.assets.particles) ? await atlas(ANNOUNCER.assets.particles).catch(() => null) : null;
      const frame = art?.frames[def.particle];
      let sprite;
      if (art && frame) {
        const image = new Image();
        image.src = art.url;
        await image.decode().catch(() => {});
        sprite = { image, x: frame.x, y: frame.y, w: frame.w, h: frame.h };
      }
      // băng nhiều lớp đã có hạt tĩnh: hạt canvas chạy bản thưa
      const lite = !!layers || document.documentElement.dataset.gfx === 'low' || innerWidth < 700 || innerHeight < 520;
      if (live && canvas.current) stop = runParticles(canvas.current, def.particle, { color: def.color, time: timeline(ms, isUpgrade(a), false), fx: fxOf(a.main), density: tuning.density, lite, sprite, noGlyph: !!layers });
    };
    void run();
    return () => { live = false; stop(); };
  }, [a?.key, a?.main, ms]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!a || !def) return null;
  const art = (sheet: typeof banners) => {
    const f = sheet?.frames[a.main];
    if (!sheet || !f) return undefined;
    const css = atlasCss(f, sheet);
    return { backgroundImage: `url(${sheet.url})`, backgroundSize: css.size, backgroundPosition: css.position };
  };
  const plate = art(banners), emblem = art(emblems);
  const upgraded = isUpgrade(a);
  const motion = upgraded ? 'upgraded' : def.animation;
  const time = timeline(ms, upgraded, prefersReducedMotion());
  const vars = Object.fromEntries(Object.entries({ ms: time.ms, wings: time.wingsAt, emblem: time.emblemAt, text: time.textAt, burst: time.burstAt, exit: time.exitMs })
    .map(([k, v]) => [`--t-${k}`, `${Math.round(v)}ms`]));
  vars['--t-k'] = String(1 / time.speed);
  const who = <>{a.name}{a.streak && a.streak >= 2 ? ` · ×${a.streak}` : ''}</>;
  return (
    <div className={`announcer ${layers ? 'layered' : ''}`} role="status" aria-live="assertive" style={{ ['--c' as any]: def.color, ...vars }} data-event={a.main}>
      <canvas ref={canvas} aria-hidden />
      {/* key theo danh hiệu: nâng cấp combo thì đổi băng và nảy nhẹ, không diễn lại hoạt ảnh vào */}
      {layers ? (
        <div key={`${a.key}:${a.main}:${ms}`} className="ann-stack">
          <Layered id={a.main} title={def.title} art={layers} fx={fxOf(a.main)} upgraded={upgraded} />
          <small className="ann-name" style={{ marginTop: `${nameOffset(a.main)}%` }}>{who}</small>
        </div>
      ) : (
        <div key={`${a.main}:${ms}`} className="ann-stack">
          <div className={`ann-card ${motion} ${plate ? 'art' : ''}`}>
            {plate && <i className="ann-plate" style={plate} />}
            {emblem && <i className="ann-emblem" style={emblem} />}
            <b>{def.title}</b>
            <small>{who}</small>
          </div>
        </div>
      )}
      {a.subs.length > 0 && <div className="ann-subs">{a.subs.map((id) => <span key={id} style={{ ['--c' as any]: ANNOUNCER.events[id].color }}>{ANNOUNCER.events[id].title}</span>)}</div>}
    </div>
  );
}
