// Một canvas cho cả màn diễn: năng lượng tụ về tâm, sóng xung kích và hạt bùng ra, bụi phép lơ lửng, rồi tan.
// Kèm hiệu ứng riêng của từng danh hiệu đặc biệt. Chỉ một vòng RAF; hàm trả về dọn sạch.
import type { AnnounceFx } from '@ccn/engine';
import type { Timeline } from './timeline';

export interface ParticleOptions {
  color: string; time: Timeline; fx: AnnounceFx | 'combo'; density?: number; lite?: boolean;
  /** băng nhiều lớp đã có huy hiệu riêng: bỏ biểu tượng lớn */ noGlyph?: boolean;
  sprite?: { image: HTMLImageElement; x: number; y: number; w: number; h: number };
}
interface Preset { sparks: number; rings: number; rays: number; bolts: number; fire?: boolean; fireworks?: number; glyph?: string; extra?: string[] }
export const PRESETS: Record<string, Preset> = {
  burst: { sparks: 18, rings: 1, rays: 0, bolts: 0 },
  blue_energy_burst: { sparks: 26, rings: 1, rays: 10, bolts: 2 },
  purple_lightning: { sparks: 30, rings: 1, rays: 0, bolts: 5 },
  orange_shockwave: { sparks: 44, rings: 3, rays: 14, bolts: 0 },
  red_explosion: { sparks: 60, rings: 2, rays: 12, bolts: 0, fire: true, extra: ['#ffd45e'] },
  gold_lightning: { sparks: 60, rings: 2, rays: 10, bolts: 7, fireworks: 3, glyph: '♞' },
  divine_rays: { sparks: 54, rings: 2, rays: 22, bolts: 0, glyph: '♛' },
  legendary_burst: { sparks: 90, rings: 3, rays: 24, bolts: 4, fireworks: 4, extra: ['#ffd45e', '#ff7ab6', '#7be0ff', '#a9f08a'] },
};
const MAX_SPARKS = 110;
const out3 = (t: number) => 1 - (1 - t) ** 3;
const clamp = (t: number) => Math.min(1, Math.max(0, t));

export function runParticles(canvas: HTMLCanvasElement, name: string, o: ParticleOptions): () => void {
  const g = canvas.getContext('2d');
  if (!g) return () => {};
  const p = PRESETS[name] ?? PRESETS.burst;
  const { ms, burstAt, exitMs } = o.time;
  const w = (canvas.width = canvas.clientWidth), h = (canvas.height = canvas.clientHeight);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h * 2) / 2;
  const share = (o.lite ? 0.4 : 1) * (o.density ?? 1);
  const count = Math.min(MAX_SPARKS, Math.round(p.sparks * share));
  const colors = [o.color, '#ffffff', '#ffe29a', ...(p.extra ?? [])];
  const rand = (n: number) => Array.from({ length: n }, (_, i) => ({
    i, a: (i / n) * Math.PI * 2 + Math.random() * 0.5, v: 0.45 + Math.random() * 0.75, size: 2 + Math.random() * 4,
    phase: Math.random() * 6.28, color: p.fire && i % 2 ? '#ff9a3c' : colors[i % colors.length],
  }));
  const sparks = rand(count), motes = rand(Math.round(22 * share)), shards = rand(Math.round(26 * share));
  const bolts = Array.from({ length: p.bolts }, (_, i) => ({ a: (i / p.bolts) * Math.PI * 2 + Math.random() * 0.5, at: i * 45, jag: Array.from({ length: 6 }, () => Math.random() - 0.5) }));
  const works = Array.from({ length: o.lite ? 0 : p.fireworks ?? 0 }, (_, i) => ({ x: cx + (Math.random() - 0.5) * w * 0.8, y: cy + (Math.random() - 0.5) * h * 0.6, at: 200 + i * 220 }));

  const dot = (x: number, y: number, size: number, color: string) => {
    if (o.sprite) g.drawImage(o.sprite.image, o.sprite.x, o.sprite.y, o.sprite.w, o.sprite.h, x - size * 2, y - size * 2, size * 4, size * 4);
    else { g.fillStyle = color; g.beginPath(); g.arc(x, y, size, 0, Math.PI * 2); g.fill(); }
  };
  const line = (x1: number, y1: number, x2: number, y2: number, width: number, color: string) => {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  const hexagon = (r: number, width: number) => {
    g.strokeStyle = o.color; g.lineWidth = width; g.beginPath();
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8); }
    g.stroke();
  };

  /** hiệu ứng riêng của danh hiệu đặc biệt; `b` = ms kể từ lúc bùng nổ, `alive` giảm khi thoát */
  const special = (b: number, alive: number) => {
    if (o.fx === 'metallic_impact') {
      if (b < 260) { g.globalAlpha = 1 - b / 260; const half = R * out3(b / 260); line(cx - half, cy, cx + half, cy, 5, '#ffffff'); }
    } else if (o.fx === 'cross_slash') {
      [1, -1].forEach((dir, i) => {
        const s = clamp((b - i * 110) / 160);
        if (!s) return;
        g.globalAlpha = alive * (1 - clamp((b - 400) / 400));
        const x = cx - R * 0.7 * dir, y = cy - h * 0.35;
        line(x, y, x + R * 1.4 * dir * s, y + h * 0.7 * s, 6 - i, i ? '#ffffff' : o.color);
      });
    } else if (o.fx === 'crown_shatter' || o.fx === 'flag_shatter') {
      const flag = o.fx === 'flag_shatter';
      for (const s of shards) {
        const d = R * 0.6 * s.v * out3(clamp(b / 700));
        g.save();
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = alive * (1 - clamp(b / 1100));
        g.translate(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d * 0.5 + (b / 1000) ** 2 * h * 0.35);
        g.rotate(s.phase + (b / 200) * (s.i % 2 ? 1 : -1));
        g.fillStyle = flag ? (s.i % 2 ? '#ffffff' : '#20242c') : (s.i % 3 ? '#ffd45e' : '#fff3c2');
        if (flag) g.fillRect(-s.size, -s.size, s.size * 2, s.size * 2);
        else { g.beginPath(); g.moveTo(0, -s.size * 2); g.lineTo(s.size, s.size); g.lineTo(-s.size, s.size * 0.5); g.fill(); }
        g.restore();
      }
    } else if (o.fx === 'void_explosion') {
      const r = Math.max(1, R * 0.75 * out3(clamp(b / 500)));
      const hole = g.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
      hole.addColorStop(0, 'rgba(10,0,25,.9)'); hole.addColorStop(0.55, 'rgba(120,40,200,.55)'); hole.addColorStop(1, 'rgba(120,40,200,0)');
      g.save();
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = alive * (1 - clamp(b / 800));
      g.fillStyle = hole; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.restore();
    } else if (o.fx === 'shield_expansion') {
      for (let i = 0; i < 3; i++) {
        const s = clamp((b - i * 130) / 500);
        if (!s || s === 1) continue;
        g.globalAlpha = 1 - s; hexagon(R * 0.2 + R * 0.7 * out3(s), 6 - i);
      }
    } else if (o.fx === 'speed_trail') {
      for (const s of shards) {
        const x = -R * 0.3 + ((b * s.v * 1.6 + s.phase * 90) % (w + R * 0.6)), y = cy + (s.i / shards.length - 0.5) * h * 0.6;
        g.globalAlpha = 0.55 * alive; line(x - 30 - s.size * 14, y, x, y, s.size * 0.7, s.color);
      }
    } else if (o.fx === 'royal_reveal') {
      for (const s of shards) {
        g.globalAlpha = 0.85 * alive;
        dot((s.phase / 6.28) * w + Math.sin(b / 300 + s.i) * 10, (b * 0.09 * s.v + s.i * 23) % h, s.size * 0.8, s.color);
      }
    }
  };

  let raf = 0;
  const start = performance.now();
  const frame = (now: number) => {
    const e = Math.max(0, now - start);
    g.clearRect(0, 0, w, h);
    if (e >= ms) return;
    const exit = clamp((e - (ms - exitMs)) / exitMs), alive = 1 - exit;
    g.globalCompositeOperation = 'lighter';
    if (e < burstAt) {
      // năng lượng hội tụ về tâm
      const t = clamp(e / burstAt);
      for (const s of sparks) {
        const d = R * (0.25 + 0.7 * s.v) * (1 - t * t), x = Math.cos(s.a) * d, y = Math.sin(s.a) * d * 0.62;
        g.globalAlpha = t * 0.9;
        line(cx + x, cy + y, cx + x * 1.14, cy + y * 1.14, s.size * 0.5, s.color);
      }
      const core = g.createRadialGradient(cx, cy, 0, cx, cy, 8 + 50 * t);
      core.addColorStop(0, '#ffffff'); core.addColorStop(0.4, o.color); core.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = t; g.fillStyle = core; g.beginPath(); g.arc(cx, cy, 8 + 50 * t, 0, Math.PI * 2); g.fill();
    } else {
      const b = (e - burstAt) * o.time.speed;
      const t = clamp(b / 750), fade = (1 - t * t) * alive;
      // tia, sóng xung kích, sét, hạt bùng ra
      if (p.rays) {
        g.save(); g.translate(cx, cy); g.rotate(b * 0.00025); g.globalAlpha = (0.24 * (1 - t) + 0.07) * alive; g.fillStyle = o.color;
        for (let i = 0; i < p.rays; i++) { g.rotate((Math.PI * 2) / p.rays); g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * 0.05); g.lineTo(R, R * 0.05); g.fill(); }
        g.restore();
      }
      for (let i = 0; i < p.rings; i++) {
        const s = clamp((b - i * 110) / 520);
        if (!s || s === 1) continue;
        g.globalAlpha = (1 - s) * 0.9; g.strokeStyle = i ? '#ffffff' : o.color; g.lineWidth = 9 * (1 - s) + 1;
        g.beginPath(); g.ellipse(cx, cy, R * out3(s), R * 0.55 * out3(s), 0, 0, Math.PI * 2); g.stroke();
      }
      for (const bolt of bolts) {
        const age = b - bolt.at;
        if (age < 0 || age > 240) continue; // mỗi tia lóe một lần: không nhấp nháy liên tục
        g.globalAlpha = 1 - age / 240; g.strokeStyle = o.color; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy);
        bolt.jag.forEach((j, k) => { const d = (R * (k + 1)) / 6; g.lineTo(cx + Math.cos(bolt.a) * d - Math.sin(bolt.a) * j * 40, cy + (Math.sin(bolt.a) * d + Math.cos(bolt.a) * j * 40) * 0.6); });
        g.stroke();
      }
      for (const s of sparks) {
        const d = R * s.v * out3(clamp(b / 800));
        g.globalAlpha = fade;
        dot(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d * 0.62 + (p.fire ? -t * 40 : t * t * 50), s.size * (1 - t * 0.5), s.color);
      }
      for (const f of works) {
        const age = (b - f.at) / 500;
        if (age < 0 || age > 1) continue;
        g.globalAlpha = (1 - age) * alive;
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; dot(f.x + Math.cos(a) * 46 * age, f.y + Math.sin(a) * 46 * age + age * age * 18, 2.5, colors[i % colors.length]); }
      }
      special(b, alive);
      // bụi phép lơ lửng trong lúc giữ; khi thoát thì bay lên và tan
      for (const m of motes) {
        g.globalAlpha = clamp(b / 300) * alive * (0.35 + 0.35 * Math.sin(b / 180 + m.phase));
        dot(cx + Math.cos(m.a) * R * 0.75 * m.v + Math.sin(b / 500 + m.phase) * 8 + Math.cos(m.a) * exit * 30,
          cy + Math.sin(m.a) * h * 0.3 * m.v - b * 0.012 * m.v - exit * 36 * m.v, m.size * 0.6 * (1 - exit * 0.7), m.color);
      }
      if (p.glyph && !o.noGlyph) {
        g.globalAlpha = fade; g.fillStyle = o.color; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `${Math.round(h * 0.26)}px serif`;
        g.fillText(p.glyph, cx, cy - h * 0.3 - out3(t) * 8);
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); g.clearRect(0, 0, w, h); };
}
