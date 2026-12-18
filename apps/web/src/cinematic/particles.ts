// ParticleManager: hạt tái dùng (pool cố định) và hiệu ứng ngắn vẽ trên một canvas 2D phủ màn hình.
// Mỗi nguyên tố có chuyển động riêng. Số hạt co giãn theo `quality` (máy yếu / giảm chuyển động).
import type { CinematicDef } from '@ccn/engine';

type Kind = CinematicDef['particles'];
interface P { on: boolean; x: number; y: number; vx: number; vy: number; ax: number; ay: number; life: number; max: number; size: number; rot: number; vr: number; color: string; kind: Kind; add: boolean; orbit?: number; cx?: number; cy?: number; r?: number }
interface Fx { t: number; dur: number; kind: Kind; x: number; y: number; seed: number; draw: (ctx: CanvasRenderingContext2D, k: number, fx: Fx) => void }
export interface Point { x: number; y: number }

const POOL = 360;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class ParticleManager {
  private ctx: CanvasRenderingContext2D;
  private pool: P[] = Array.from({ length: POOL }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, life: 0, max: 1, size: 1, rot: 0, vr: 0, color: '#fff', kind: 'ember' as Kind, add: true }));
  private fx: Fx[] = [];
  quality = 1;
  w = 0; h = 0;
  constructor(private canvas: HTMLCanvasElement, private colors: CinematicDef['colors'], private kind: Kind) {
    this.ctx = canvas.getContext('2d')!;
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * (this.quality < 0.6 ? 0.6 : 1);
    this.w = this.canvas.clientWidth; this.h = this.canvas.clientHeight;
    this.canvas.width = Math.max(1, Math.round(this.w * dpr)); this.canvas.height = Math.max(1, Math.round(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  private spawn(): P | null {
    for (const p of this.pool) if (!p.on) { p.on = true; return p; }
    return null; // hết chỗ thì bỏ hạt, không cấp phát thêm
  }
  private color(): string { return [this.colors.primary, this.colors.secondary, this.colors.accent][(Math.random() * 3) | 0]; }

  /** Phát liên tục ở vùng quanh tâm (giai đoạn tích năng lượng). `n` là số hạt cần trong lần gọi này. */
  stream(cx: number, cy: number, n: number) {
    const count = Math.round(n * this.quality);
    for (let i = 0; i < count; i++) {
      const p = this.spawn(); if (!p) return;
      const kind = this.kind;
      Object.assign(p, { kind, color: this.color(), add: kind !== 'leaf' && kind !== 'puff', rot: rnd(0, 6.28), vr: rnd(-3, 3), life: 0, ax: 0, ay: 0, orbit: undefined });
      if (kind === 'swirl') { const r = rnd(80, 240), a = rnd(0, 6.28); Object.assign(p, { cx, cy, r, orbit: a, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.6, vx: 0, vy: 0, max: rnd(0.5, 0.9), size: rnd(1.5, 3) }); }
      else if (kind === 'shard') { const a = rnd(0, 6.28), r = rnd(160, 320); Object.assign(p, { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.7, vx: -Math.cos(a) * r * 1.6, vy: -Math.sin(a) * r * 1.1, max: rnd(0.35, 0.6), size: rnd(4, 9) }); }
      else if (kind === 'puff') Object.assign(p, { x: rnd(0, this.w), y: rnd(this.h * 0.25, this.h * 0.8), vx: rnd(-40, 40), vy: rnd(-20, 10), max: rnd(0.7, 1.1), size: rnd(40, 90) });
      else if (kind === 'bolt') { const a = rnd(0, 6.28), r = rnd(30, 150); Object.assign(p, { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.6, vx: rnd(-200, 200), vy: rnd(-200, 200), max: rnd(0.08, 0.2), size: rnd(10, 26) }); }
      else if (kind === 'leaf') Object.assign(p, { x: rnd(0, this.w), y: this.h + 10, vx: rnd(-60, 60), vy: rnd(-260, -120), ay: 60, max: rnd(0.8, 1.2), size: rnd(6, 12) });
      else if (kind === 'snow') Object.assign(p, { x: rnd(0, this.w), y: -10, vx: rnd(-30, 30), vy: rnd(120, 260), max: rnd(0.8, 1.3), size: rnd(3, 8) });
      else if (kind === 'drop') Object.assign(p, { x: this.w + 10, y: rnd(this.h * 0.2, this.h * 0.85), vx: rnd(-900, -500), vy: rnd(-30, 30), max: rnd(0.4, 0.7), size: rnd(2, 5) }); // dòng chảy ngược: phải → trái
      else Object.assign(p, { x: rnd(0, this.w), y: this.h + 10, vx: rnd(-50, 50), vy: rnd(-420, -200), max: rnd(0.7, 1.2), size: rnd(2, 5) });
    }
  }

  /** Tia / va chạm tại các điểm mục tiêu (giai đoạn tung chiêu). Điểm rỗng thì dùng giữa màn hình. */
  impact(points: Point[]) {
    const pts = points.length ? points : [{ x: this.w * 0.5, y: this.h * 0.55 }];
    const q = this.quality;
    for (const [i, pt] of pts.entries()) {
      const seed = Math.random() * 1000;
      this.fx.push({ t: 0, dur: 0.55, kind: this.kind, x: pt.x, y: pt.y, seed: seed + i, draw: DRAW[this.kind](this.colors, q, this.w, this.h) });
      this.fx.push({ t: 0, dur: 0.45, kind: this.kind, x: pt.x, y: pt.y, seed, draw: ring(this.colors.secondary) });
      const n = Math.round(26 * q);
      for (let k = 0; k < n; k++) {
        const p = this.spawn(); if (!p) break;
        const a = rnd(0, 6.28), v = rnd(120, 520);
        Object.assign(p, { on: true, kind: this.kind, x: pt.x, y: pt.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, ax: 0, ay: this.kind === 'ember' || this.kind === 'leaf' ? -120 : 240, life: 0, max: rnd(0.3, 0.7), size: rnd(2, 6), rot: rnd(0, 6.28), vr: rnd(-8, 8), color: this.color(), add: this.kind !== 'leaf' && this.kind !== 'puff', orbit: undefined });
      }
    }
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (!p.on) continue;
      p.life += dt;
      if (p.life >= p.max) { p.on = false; continue; }
      if (p.orbit !== undefined && p.cx !== undefined && p.r !== undefined) { p.orbit += dt * 7 * (1 + (p.life / p.max)); const r = p.r * (1 - p.life / p.max * 0.7); p.x = p.cx + Math.cos(p.orbit) * r; p.y = p.cy! + Math.sin(p.orbit) * r * 0.6; }
      else { p.vx += p.ax * dt; p.vy += p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      p.rot += p.vr * dt;
    }
    this.fx = this.fx.filter((f) => (f.t += dt) < f.dur);
  }

  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    for (const p of this.pool) {
      if (!p.on) continue;
      const k = p.life / p.max, a = (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      c.globalAlpha = Math.max(0, a); c.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      c.fillStyle = c.strokeStyle = p.color;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      switch (p.kind) {
        case 'swirl': c.lineWidth = p.size; c.beginPath(); c.arc(0, 0, p.size * 5, 0, 1.3); c.stroke(); break;
        case 'shard': c.beginPath(); c.moveTo(0, -p.size); c.lineTo(p.size * 0.7, p.size * 0.6); c.lineTo(-p.size * 0.7, p.size * 0.8); c.closePath(); c.fill(); break;
        case 'puff': { const g = c.createRadialGradient(0, 0, 0, 0, 0, p.size); g.addColorStop(0, p.color); g.addColorStop(1, 'transparent'); c.globalAlpha *= 0.35; c.fillStyle = g; c.beginPath(); c.arc(0, 0, p.size, 0, 6.3); c.fill(); break; }
        case 'bolt': c.lineWidth = 2; c.beginPath(); c.moveTo(-p.size, 0); c.lineTo(-p.size * 0.2, -3); c.lineTo(p.size * 0.2, 3); c.lineTo(p.size, 0); c.stroke(); break;
        case 'leaf': c.beginPath(); c.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, 6.3); c.fill(); break;
        case 'snow': c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { c.rotate(1.047); c.beginPath(); c.moveTo(-p.size, 0); c.lineTo(p.size, 0); c.stroke(); } break;
        case 'drop': c.lineWidth = p.size * 0.7; c.beginPath(); c.moveTo(0, 0); c.lineTo(p.size * 9, 0); c.stroke(); break;
        default: c.beginPath(); c.arc(0, 0, p.size, 0, 6.3); c.fill();
      }
      c.restore();
    }
    for (const f of this.fx) { c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; c.save(); f.draw(c, f.t / f.dur, f); c.restore(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  clear() { for (const p of this.pool) p.on = false; this.fx.length = 0; this.ctx.clearRect(0, 0, this.w, this.h); }
}

const ring = (color: string) => (c: CanvasRenderingContext2D, k: number, f: Fx) => {
  c.globalAlpha = 1 - k; c.strokeStyle = color; c.lineWidth = 8 * (1 - k) + 1;
  c.beginPath(); c.ellipse(f.x, f.y, 20 + k * 220, (20 + k * 220) * 0.6, 0, 0, 6.3); c.stroke();
};
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

type Maker = (col: CinematicDef['colors'], q: number, w: number, h: number) => (c: CanvasRenderingContext2D, k: number, f: Fx) => void;
/** Hiệu ứng tung chiêu đặc trưng của từng nguyên tố, vẽ tại điểm mục tiêu. */
const DRAW: Record<Kind, Maker> = {
  // Phong: luồng xoáy nhiều vòng cung
  swirl: (col) => (c, k, f) => { c.strokeStyle = col.secondary; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.globalAlpha = (1 - k) * 0.8; c.lineWidth = 5 - i * 0.7; c.beginPath(); const r = 30 + i * 26 + k * 40; c.ellipse(f.x, f.y, r, r * 0.55, k * 6 + i, 0, 4.2); c.stroke(); } },
  // Thạch: các mảnh đá hội tụ thành khiên rồi rung
  shard: (col) => (c, k, f) => { const r = rng(f.seed | 0); c.fillStyle = col.primary; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + r(), d = (1 - Math.min(1, k * 2)) * 140 + 46; c.globalAlpha = 1 - k * 0.6; c.save(); c.translate(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.7); c.rotate(a + k * 2); c.fillRect(-9, -14, 18, 28); c.restore(); } if (k > 0.35) { c.globalAlpha = (k - 0.35) * 1.2 * (1 - k); c.strokeStyle = col.secondary; c.lineWidth = 6; c.beginPath(); c.ellipse(f.x, f.y, 58, 66, 0, 0, 6.3); c.stroke(); } },
  // Vân: mây tỏa ra
  puff: (col) => (c, k, f) => { const r = rng(f.seed | 0); for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 20 + k * 110; const g = c.createRadialGradient(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.6, 0, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.6, 60); g.addColorStop(0, col.secondary); g.addColorStop(1, 'transparent'); c.globalAlpha = (1 - k) * 0.5; c.fillStyle = g; c.beginPath(); c.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.6, 60, 0, 6.3); c.fill(); } },
  // Lôi: tia sét từ trên xuống + chớp
  bolt: (col) => (c, k, f) => { const r = rng(Math.floor(k * 14) * 97 + (f.seed | 0)); c.strokeStyle = col.accent; c.shadowColor = col.primary; c.shadowBlur = 24; c.lineWidth = 5 * (1 - k) + 1; c.globalAlpha = Math.min(1, (1 - k) * 1.6); c.beginPath(); let x = f.x + (r() - 0.5) * 60, y = 0; c.moveTo(x, y); const steps = 9; for (let i = 1; i <= steps; i++) { y = (f.y * i) / steps; x = i === steps ? f.x : f.x + (r() - 0.5) * 90 * (1 - i / steps); c.lineTo(x, y); } c.stroke(); if (k < 0.12) { c.globalAlpha = 0.35 * (1 - k / 0.12); c.fillStyle = col.accent; c.fillRect(f.x - 400, f.y - 400, 800, 800); } },
  // Mộc: rễ cây trồi lên từ mặt đất, vươn dần
  leaf: (col) => (c, k, f) => { const r = rng(f.seed | 0); c.strokeStyle = col.primary; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.4, len = (50 + r() * 70) * Math.min(1, k * 2.2); c.globalAlpha = 1 - k * 0.7; c.lineWidth = 6 - i * 0.6; c.beginPath(); c.moveTo(f.x + (r() - 0.5) * 40, f.y + 28); c.quadraticCurveTo(f.x + Math.cos(a + 0.8) * len * 0.5, f.y + 28 + Math.sin(a) * len * 0.5, f.x + Math.cos(a) * len, f.y + 28 + Math.sin(a) * len); c.stroke(); } },
  // Băng: tinh thể sáu cạnh nở ra quanh mục tiêu
  snow: (col) => (c, k, f) => { c.strokeStyle = col.secondary; c.lineCap = 'round'; const R = (30 + Math.min(1, k * 2.5) * 70); c.globalAlpha = 1 - k * 0.5; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; c.lineWidth = 5; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(a) * R, f.y + Math.sin(a) * R * 0.75); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(f.x + Math.cos(a) * R * 0.6, f.y + Math.sin(a) * R * 0.45); c.lineTo(f.x + Math.cos(a + 0.6) * R * 0.85, f.y + Math.sin(a + 0.6) * R * 0.64); c.stroke(); } },
  // Thủy: nước bắn tung và vệt dòng chảy ngược (phải → trái)
  drop: (col) => (c, k, f) => { const r = rng(f.seed | 0); c.strokeStyle = col.secondary; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const y = f.y + (r() - 0.5) * 100, len = 80 + r() * 120, x = f.x + 160 - k * 380 + r() * 60; c.globalAlpha = (1 - k) * 0.8; c.lineWidth = 3 + r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke(); } c.fillStyle = col.accent; for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = k * (50 + r() * 90); c.globalAlpha = 1 - k; c.beginPath(); c.arc(f.x + Math.cos(a) * d, f.y - Math.abs(Math.sin(a)) * d - k * 20, 3 + r() * 3, 0, 6.3); c.fill(); } },
  // Hỏa: cột lửa bốc lên + sóng nhiệt
  ember: (col) => (c, k, f) => { const h = 320 * Math.min(1, k * 3) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1); const g = c.createLinearGradient(0, f.y, 0, f.y - h); g.addColorStop(0, col.accent); g.addColorStop(0.35, col.secondary); g.addColorStop(1, 'transparent'); c.globalAlpha = 0.9 * (1 - k * 0.4); c.fillStyle = g; c.beginPath(); c.moveTo(f.x - 34, f.y + 18); c.quadraticCurveTo(f.x - 46, f.y - h * 0.5, f.x, f.y - h); c.quadraticCurveTo(f.x + 46, f.y - h * 0.5, f.x + 34, f.y + 18); c.closePath(); c.fill(); },
};
