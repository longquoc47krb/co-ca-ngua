// Băng dùng vật phẩm, cùng ngôn ngữ với băng lời bình: bảy lớp theo độ hiếm (gói của Codex, thiếu thì vẽ bằng CSS),
// ảnh vật phẩm lắp vào ổ huy hiệu, tên vật phẩm là chữ do game vẽ.
import { ANNOUNCER, type ItemDef } from '@ccn/engine';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../cinematic/settings';
import { duckMusic, hasAsset, playClip, preloadPack, sfx } from '../sound';
import { ItemIcon } from '../ui';
import { LAYERS, peekPack, preloadPacks, type LayerName } from './art';
import layout from './itemLayout.json';
import { runParticles } from './particles';

const [W, H] = layout.canvas;
type Box = [x: number, y: number, w: number, h: number, pivotX?: number, pivotY?: number];
const place = ([x, y, w, h, px = 0.5, py = 0.5]: Box) => ({
  left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`, transformOrigin: `${px * 100}% ${py * 100}%`,
});

const packId = (rarity: string) => ANNOUNCER.item.layers + rarity;
/** Gọi khi vào trận: tải ngầm năm bộ lớp và gói tiếng, không chặn gì. */
export function preloadItemBanners() {
  preloadPacks(Object.keys(ANNOUNCER.item.rarities).map(packId));
  if (hasAsset(ANNOUNCER.item.sfx)) void preloadPack('item_banner_sfx');
}

export function ItemBanner({ item, owner, ownerColor, text, ms }: { item: ItemDef; owner: string; ownerColor: string; text: string; ms: number }) {
  const { color } = ANNOUNCER.item.rarities[item.rarity];
  // chọn bản vẽ một lần: gói tải xong muộn chỉ dùng cho lần sau
  const [art] = useState(() => peekPack(packId(item.rarity)));
  const reduced = prefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<SVGTextElement>(null);
  const gradient = useId();
  const [y, maxWidth, fontSize] = layout.text;
  // nhịp nhanh hơn băng combo: cả băng chỉ hiện chừng 1,7 giây
  const k = Math.min(1, ms / 1700);
  const time = { ms, wingsAt: 60 * k, emblemAt: 130 * k, textAt: 220 * k, burstAt: 300 * k, exitMs: 260 * k, speed: 1 / k };

  useLayoutEffect(() => {
    const el = title.current;
    if (!el?.getComputedTextLength) return;
    el.style.fontSize = `${fontSize}px`;
    const len = el.getComputedTextLength();
    if (len > maxWidth) el.style.fontSize = `${(fontSize * maxWidth) / len}px`;
  }, [item.name, fontSize, maxWidth]);

  useEffect(() => {
    if (!(hasAsset(ANNOUNCER.item.sfx) && playClip('item_banner_sfx', item.rarity))) sfx.cutinItem();
    duckMusic(true);
    const stop = !reduced && canvas.current ? runParticles(canvas.current, 'burst', { color, time, fx: 'combo', density: 0.5, lite: true, noGlyph: true }) : undefined;
    return () => { duckMusic(false); stop?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const layer = (n: LayerName) => {
    const img = art?.[n];
    return <i key={n} className={`ly ly-${n}${img ? '' : ' ph'}`}
      style={{ ...place(layout.layers[n] as Box), ...(img ? { backgroundImage: `url("${img.url}")`, backgroundSize: img.size, backgroundPosition: img.position } : {}) }} />;
  };
  const vars = Object.fromEntries(Object.entries({ ms: time.ms, wings: time.wingsAt, emblem: time.emblemAt, text: time.textAt, burst: time.burstAt, exit: time.exitMs })
    .map(([name, v]) => [`--t-${name}`, `${Math.round(v)}ms`]));
  const [, plateTop, , plateHeight] = layout.layers.backplate;

  return (
    <div className={`announcer layered item-banner r-${item.rarity}`} role="status" data-item={item.id} style={{ ['--c' as any]: color, ['--t-k' as any]: String(k), ...vars }}>
      <canvas ref={canvas} aria-hidden />
      <div className="ann-stack">
        <div className="ann-stage fx-combo enter">
          <div className="ann-fx">{LAYERS.slice(0, 2).map(layer)}</div>
          <i className="ann-gather" />
          <i className="ann-glow" />
          {LAYERS.slice(2, 5).map(layer)}
          <span className="item-socket" style={place(layout.socket as Box)}><ItemIcon item={item} size="256" /></span>
          {LAYERS.slice(5).map(layer)}
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                {layout.gradient.map((c, i) => <stop key={i} offset={i / (layout.gradient.length - 1)} stopColor={c} />)}
              </linearGradient>
            </defs>
            <text ref={title} x={W / 2} y={y} fill={`url(#${gradient})`}>{item.name}</text>
          </svg>
          <span className="ann-sr">{item.name}</span>
        </div>
        {/* đưa câu mô tả lên sát đáy khung */}
        <div className="item-note" style={{ marginTop: `${((plateTop + plateHeight - H - 40) / W) * 100}%` }}>
          <b style={{ color: ownerColor }}>{owner}</b>
          {text && <span>{text}</span>}
        </div>
      </div>
    </div>
  );
}
