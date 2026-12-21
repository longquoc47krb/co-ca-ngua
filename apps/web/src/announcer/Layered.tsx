// Băng nhiều lớp theo bố cục A27 (hệ 1536×768): hào quang, hạt, hai cánh, huy hiệu, khung, ngọc rồi chữ.
import type { AnnounceId } from '@ccn/engine';
import { useId, useLayoutEffect, useRef } from 'react';
import { LAYERS, type LayerArt, type LayerName } from './art';
import layout from './layout.json';

const [W, H] = layout.canvas;
type Box = [x: number, y: number, w: number, h: number, pivotX: number, pivotY: number];

/** Đưa dòng tên lên sát đáy khung (đáy khung mỗi danh hiệu một khác); đơn vị % bề rộng như margin CSS. */
export function nameOffset(id: AnnounceId) {
  const [, top, , height] = layout.events[id].layers.backplate;
  return ((top + height - H - 40) / W) * 100;
}

export function Layered({ id, title, art, fx, upgraded }: { id: AnnounceId; title: string; art: LayerArt; fx: string; upgraded: boolean }) {
  const def = layout.events[id];
  const [y, maxWidth, fontSize] = def.text;
  const text = useRef<SVGTextElement>(null);
  const gradient = useId();

  useLayoutEffect(() => {
    const el = text.current;
    if (!el?.getComputedTextLength) return;
    el.style.fontSize = `${fontSize}px`;
    const len = el.getComputedTextLength();
    if (len > maxWidth) el.style.fontSize = `${(fontSize * maxWidth) / len}px`;
  }, [title, fontSize, maxWidth]);

  const layer = (n: LayerName) => {
    const [x, top, w, h, px, py] = def.layers[n] as Box;
    const img = art[n];
    return (
      <i key={n} className={`ly ly-${n}`} style={{
        left: `${(x / W) * 100}%`, top: `${(top / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`,
        transformOrigin: `${px * 100}% ${py * 100}%`, backgroundImage: `url("${img.url}")`, backgroundSize: img.size, backgroundPosition: img.position,
      }} />
    );
  };
  /** vệt sáng chỉ chạy trên khung kim loại và chữ: cắt theo hình của khung */
  const sweep = () => {
    const [x, top, w, h] = def.layers.backplate as Box;
    const { url, size, position } = art.backplate;
    const image = `url("${url}")`;
    return {
      left: `${(x / W) * 100}%`, top: `${(top / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`,
      maskImage: image, maskSize: size, maskPosition: position, WebkitMaskImage: image, WebkitMaskSize: size, WebkitMaskPosition: position,
    };
  };
  return (
    <div className={`ann-stage fx-${fx} ${upgraded ? 'upgraded' : 'enter'}`}>
      {/* hai lớp sáng cộng màu với nhau trong một nhóm riêng */}
      <div className="ann-fx">{LAYERS.slice(0, 2).map(layer)}</div>
      <i className="ann-gather" />
      <i className="ann-glow" />
      {LAYERS.slice(2).map(layer)}
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            {layout.gradient.map((c, i) => <stop key={i} offset={i / (layout.gradient.length - 1)} stopColor={c} />)}
          </linearGradient>
        </defs>
        <text ref={text} x={W / 2} y={y} fill={`url(#${gradient})`}>{title}</text>
      </svg>
      <div className="ann-sweep" style={sweep()}><i /></div>
      <span className="ann-sr">{title}</span>
    </div>
  );
}
