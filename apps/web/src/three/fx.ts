// Hiệu ứng vẽ bằng code (hạt + vòng sáng). Dữ liệu chỉ nêu tên hiệu ứng (`presentation.fx`); cách vẽ nằm ở đây.
import * as THREE from 'three';
import { atlas } from '../assets';
import { THEME } from '../theme';

type Shape = 'dot' | 'star' | 'leaf' | 'rock' | 'bolt' | 'flake' | 'drop' | 'flame' | 'cloud' | 'spike' | 'link' | 'note' | 'coin' | 'streak' | 'shield' | 'shoe';
type Motion = 'rise' | 'fall' | 'burst' | 'orbit' | 'gather' | 'strike' | 'trail';
interface Layer { shape: Shape; color: number; count: number; motion: Motion; size: number; radius: number; height?: number }
interface Recipe { layers: Layer[]; ring?: number; seconds: number }

const RECIPES: Record<string, Recipe> = {
  wind: { seconds: 0.9, ring: 0x9ff0dc, layers: [{ shape: 'streak', color: 0xd9fff6, count: 14, motion: 'orbit', size: 0.55, radius: 0.7, height: 1.1 }, { shape: 'leaf', color: 0x7fd6c2, count: 8, motion: 'orbit', size: 0.22, radius: 0.55, height: 1 }] },
  stone: { seconds: 1, ring: 0xc8a982, layers: [{ shape: 'rock', color: 0xb59a7c, count: 12, motion: 'gather', size: 0.32, radius: 1.1 }, { shape: 'shield', color: 0xffe2b0, count: 1, motion: 'strike', size: 1.1, radius: 0, height: 0.6 }] },
  cloud: { seconds: 1, ring: 0xe8eefc, layers: [{ shape: 'cloud', color: 0xffffff, count: 9, motion: 'orbit', size: 0.55, radius: 0.55, height: 0.8 }, { shape: 'star', color: 0xfff2a8, count: 8, motion: 'burst', size: 0.2, radius: 1 }] },
  lightning: { seconds: 0.8, ring: 0xd9b8ff, layers: [{ shape: 'bolt', color: 0xfff27a, count: 3, motion: 'strike', size: 1.6, radius: 0.25, height: 0.7 }, { shape: 'dot', color: 0xc99cff, count: 18, motion: 'burst', size: 0.16, radius: 1.2 }] },
  roots: { seconds: 1, ring: 0x6fbf5a, layers: [{ shape: 'leaf', color: 0x7ed663, count: 14, motion: 'rise', size: 0.3, radius: 0.55, height: 1 }, { shape: 'spike', color: 0x4f8f3a, count: 7, motion: 'gather', size: 0.45, radius: 0.9 }] },
  ice: { seconds: 1.1, ring: 0x9fe2ff, layers: [{ shape: 'flake', color: 0xd8f4ff, count: 16, motion: 'fall', size: 0.3, radius: 0.75, height: 1.6 }, { shape: 'spike', color: 0x9fdcff, count: 8, motion: 'gather', size: 0.5, radius: 0.95 }] },
  wave: { seconds: 1.1, ring: 0x5aa8ff, layers: [{ shape: 'drop', color: 0x8fd0ff, count: 20, motion: 'orbit', size: 0.26, radius: 0.75, height: 0.7 }, { shape: 'drop', color: 0x3b7fd0, count: 10, motion: 'burst', size: 0.22, radius: 1 }] },
  fire: { seconds: 1, ring: 0xff8a3d, layers: [{ shape: 'flame', color: 0xff7a2a, count: 18, motion: 'rise', size: 0.45, radius: 0.55, height: 1.3 }, { shape: 'dot', color: 0xffd25a, count: 14, motion: 'burst', size: 0.14, radius: 1 }] },
  talisman: { seconds: 1, ring: 0xffd45a, layers: [{ shape: 'shield', color: 0xffe27a, count: 1, motion: 'strike', size: 1, radius: 0, height: 0.6 }, { shape: 'star', color: 0xfff2a8, count: 10, motion: 'rise', size: 0.22, radius: 0.6, height: 1.2 }] },
  grass: { seconds: 0.9, ring: 0x9be15a, layers: [{ shape: 'leaf', color: 0xb6ee6a, count: 16, motion: 'rise', size: 0.26, radius: 0.6, height: 1.2 }] },
  firecracker: { seconds: 0.8, ring: 0xff5a4a, layers: [{ shape: 'star', color: 0xffd23a, count: 14, motion: 'burst', size: 0.34, radius: 1.3 }, { shape: 'dot', color: 0xff4d3a, count: 20, motion: 'burst', size: 0.18, radius: 1 }, { shape: 'cloud', color: 0xcfc6bb, count: 5, motion: 'rise', size: 0.5, radius: 0.4, height: 0.9 }] },
  spikes: { seconds: 0.9, ring: 0xb98a54, layers: [{ shape: 'spike', color: 0xd8c39a, count: 12, motion: 'gather', size: 0.5, radius: 0.9 }] },
  rope: { seconds: 1, ring: 0xd9a75a, layers: [{ shape: 'link', color: 0xe6c27a, count: 18, motion: 'trail', size: 0.26, radius: 0, height: 0.9 }] },
  horseshoe: { seconds: 1, ring: 0xaab6c6, layers: [{ shape: 'shoe', color: 0xdfe7f2, count: 7, motion: 'orbit', size: 0.34, radius: 0.7, height: 0.8 }] },
  bell: { seconds: 1.1, ring: 0xffe08a, layers: [{ shape: 'note', color: 0xffe08a, count: 10, motion: 'rise', size: 0.32, radius: 0.7, height: 1.4 }] },
  fortune: { seconds: 1, ring: 0xffc83a, layers: [{ shape: 'coin', color: 0xffd34a, count: 18, motion: 'fall', size: 0.26, radius: 0.7, height: 1.7 }, { shape: 'star', color: 0xfff6c0, count: 8, motion: 'burst', size: 0.2, radius: 0.9 }] },
  // không gắn với kỹ năng nào
  capture: { seconds: 0.8, ring: 0xff6a4a, layers: [{ shape: 'star', color: 0xffe14a, count: 10, motion: 'burst', size: 0.36, radius: 1.3 }, { shape: 'cloud', color: 0xf2e6d2, count: 8, motion: 'burst', size: 0.45, radius: 0.8 }] },
  trap: { seconds: 0.9, ring: 0xd0503a, layers: [{ shape: 'spike', color: 0xe0c890, count: 10, motion: 'gather', size: 0.5, radius: 0.85 }, { shape: 'leaf', color: 0x6fbf5a, count: 10, motion: 'burst', size: 0.24, radius: 1 }] },
};

const textures = new Map<Shape, THREE.Texture>();
/** Hình trắng trên canvas 64px; màu do material quyết định. */
export function shapeTexture(shape: Shape): THREE.Texture {
  let t = textures.get(shape);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 7;
  const poly = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const line = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const disc = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const draw: Record<Shape, () => void> = {
    dot: () => disc(32, 32, 22),
    star: () => poly(32, 4, 40, 24, 60, 26, 44, 40, 50, 60, 32, 48, 14, 60, 20, 40, 4, 26, 24, 24),
    leaf: () => { g.beginPath(); g.moveTo(8, 56); g.quadraticCurveTo(6, 8, 58, 8); g.quadraticCurveTo(56, 58, 8, 56); g.fill(); },
    rock: () => poly(14, 20, 36, 8, 56, 24, 52, 50, 28, 58, 8, 42),
    bolt: () => poly(36, 2, 12, 36, 28, 36, 20, 62, 52, 24, 36, 24, 46, 2),
    flake: () => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3, x = Math.cos(a) * 26, y = Math.sin(a) * 26; line(32 - x, 32 - y, 32 + x, 32 + y); } },
    drop: () => { g.beginPath(); g.moveTo(32, 4); g.quadraticCurveTo(58, 40, 32, 58); g.quadraticCurveTo(6, 40, 32, 4); g.fill(); },
    flame: () => { g.beginPath(); g.moveTo(34, 2); g.quadraticCurveTo(62, 34, 46, 54); g.quadraticCurveTo(32, 66, 18, 54); g.quadraticCurveTo(4, 36, 22, 20); g.quadraticCurveTo(24, 34, 32, 34); g.quadraticCurveTo(26, 16, 34, 2); g.fill(); },
    cloud: () => { disc(22, 38, 15); disc(38, 28, 18); disc(48, 40, 13); g.fillRect(20, 40, 30, 13); },
    spike: () => poly(32, 2, 48, 60, 16, 60),
    link: () => { g.beginPath(); g.ellipse(32, 32, 24, 14, -0.6, 0, Math.PI * 2); g.stroke(); },
    note: () => { disc(20, 48, 11); line(29, 48, 29, 10, 52, 16); },
    coin: () => { disc(32, 32, 26); g.globalCompositeOperation = 'destination-out'; g.fillRect(24, 24, 16, 16); g.globalCompositeOperation = 'source-over'; },
    streak: () => { g.beginPath(); g.ellipse(32, 32, 30, 4, 0, 0, Math.PI * 2); g.fill(); },
    shield: () => { g.beginPath(); g.moveTo(32, 4); g.lineTo(56, 14); g.quadraticCurveTo(54, 46, 32, 60); g.quadraticCurveTo(10, 46, 8, 14); g.closePath(); g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; g.stroke(); },
    shoe: () => { g.lineWidth = 12; g.beginPath(); g.arc(32, 30, 20, Math.PI * 0.85, Math.PI * 2.15); g.stroke(); line(15, 40, 18, 56); line(49, 40, 46, 56); },
  };
  draw[shape]();
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  textures.set(shape, t);
  return t;
}

export interface Fx { node: THREE.Group; seconds: number; update: (k: number) => void; dispose: () => void }

export const hasFx = (name: string | undefined): name is string => !!name && name in RECIPES;

/** `to`: đầu kia của hiệu ứng nối hai quân, tính tương đối từ điểm đặt hiệu ứng. */
export function createFx(name: string, to?: THREE.Vector3): Fx | null {
  const recipe = RECIPES[name];
  if (!recipe) return null;
  const node = new THREE.Group();
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const updates: ((k: number) => void)[] = [];

  if (recipe.ring !== undefined) {
    const geo = new THREE.RingGeometry(0.42, 0.56, 40);
    const mat = new THREE.MeshBasicMaterial({ color: recipe.ring, transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.renderOrder = 3;
    node.add(ring); materials.push(mat); geometries.push(geo);
    updates.push((k) => { ring.scale.setScalar(0.6 + k * 2); mat.opacity = 1 - k; });
  }

  for (const layer of recipe.layers) {
    for (let i = 0; i < layer.count; i++) {
      const mat = new THREE.SpriteMaterial({ map: shapeTexture(layer.shape), color: layer.color, transparent: true, depthTest: false });
      const s = new THREE.Sprite(mat);
      s.renderOrder = 4;
      node.add(s); materials.push(mat);
      const u = i / layer.count;
      // rải đều nhưng không thẳng hàng, giống nhau giữa các lần chơi
      const jitter = (i * 0.618) % 1;
      const angle = u * Math.PI * 2;
      const h = layer.height ?? 0.8;
      updates.push((k) => {
        let x = 0, y = 0.4, z = 0, size = layer.size, alpha = k < 0.75 ? 1 : (1 - k) / 0.25;
        const r = layer.radius;
        switch (layer.motion) {
          case 'rise': x = Math.cos(angle) * r * (0.4 + jitter * 0.6); z = Math.sin(angle) * r * (0.4 + jitter * 0.6); y = 0.1 + ((k * 1.4 + jitter) % 1) * h; size *= 1 - k * 0.3; break;
          case 'fall': x = Math.cos(angle) * r * (0.3 + jitter); z = Math.sin(angle) * r * (0.3 + jitter); y = h * (1 - ((k * 1.2 + jitter * 0.8) % 1)) + 0.1; mat.rotation = k * 4 + i; break;
          case 'burst': { const e = 1 - (1 - k) ** 3; x = Math.cos(angle) * r * e; z = Math.sin(angle) * r * e; y = 0.45 + Math.sin(e * Math.PI) * (0.3 + jitter * 0.6); mat.rotation = e * 3 + i; size *= 1.2 - k * 0.5; break; }
          case 'orbit': { const a = angle + k * Math.PI * 3; x = Math.cos(a) * r; z = Math.sin(a) * r; y = 0.15 + u * h + Math.sin(a * 2) * 0.08; if (layer.shape === 'shoe') mat.rotation = -a; break; }
          case 'gather': { const d = r * Math.max(0.35, 1 - k * 1.8); x = Math.cos(angle) * d; z = Math.sin(angle) * d; y = 0.12 + size * 0.5 * Math.min(1, k * 3); size *= Math.min(1, k * 3); break; }
          case 'strike': { const hit = Math.min(1, k * 4); x = (i - (layer.count - 1) / 2) * r; y = h + (1 - hit) * 2.2; size *= 1 + Math.sin(Math.min(1, k * 2) * Math.PI) * 0.25; alpha *= layer.shape === 'bolt' && k > 0.25 && Math.sin(k * 60 + i) < 0 ? 0.25 : 1; break; }
          case 'trail': { const end = to ?? new THREE.Vector3(0, 0, 0); const p = Math.min(1, u * 0.7 + k * 0.9); x = end.x * p; z = end.z * p; y = 0.4 + Math.sin(p * Math.PI) * h; alpha *= k * 2 > u ? 1 : 0; break; }
        }
        s.position.set(x, y, z);
        s.scale.setScalar(Math.max(0.001, size));
        mat.opacity = Math.max(0, Math.min(1, alpha));
      });
    }
  }

  const update = (k: number) => updates.forEach((f) => f(k));
  update(0);
  return { node, seconds: recipe.seconds, update, dispose: () => { materials.forEach((m) => m.dispose()); geometries.forEach((g) => g.dispose()); node.removeFromParent(); } };
}

const statusTextures = new Map<string, THREE.Texture>();
const STATUS_COLOR: Record<string, string> = { shield: '#6fc0ff', sleep: '#c7a4ff', slow: '#ffb266', silence: '#ff8a9a', cc_immunity: '#9ff0c0', frost_mark: '#9fe2ff', water_phantom: '#5aa8ff', reflect: '#a8e6ff', stealth: '#b9c3d6', revive: '#ff9fb4', anchor: '#d9b877', stasis: '#8ff0e8', bounty: '#ffd34a', marked: '#ff6b5e', item_lock: '#e0a060' };
/** Trạng thái chưa có khung trong atlas: huy hiệu dùng hình vẽ sẵn. */
const STATUS_SHAPE: Record<string, Shape> = { frost_mark: 'flake', water_phantom: 'drop' };
/** Trạng thái có quầng duy trì quanh quân. */
export const AURAS: Record<string, { shape: Shape; color: number; ring: number }> = {
  frost_mark: { shape: 'flake', color: 0xd8f4ff, ring: 0x9fe2ff },
  water_phantom: { shape: 'drop', color: 0x8fd0ff, ring: 0x3b8fe0 },
};

/** Atlas icon trạng thái do Codex làm (ui.status_icon_atlas); chưa tải được thì huy hiệu vẽ bằng code. */
let statusIcons: { img: HTMLImageElement; frames: Record<string, { x: number; y: number; w: number; h: number }> } | null = null;
export async function loadStatusIcons(): Promise<boolean> {
  if (statusIcons) return false;
  const sheet = await atlas(THEME.assets.statusIcons);
  if (!sheet) return false;
  const img = new Image();
  img.src = sheet.url;
  await img.decode();
  statusIcons = { img, frames: sheet.frames };
  statusTextures.clear();
  return true;
}

/** Hình đơn sắc từ atlas, tô màu `color`, vẽ vào giữa huy hiệu 96×96. */
function drawIcon(g: CanvasRenderingContext2D, kind: string, color: string): boolean {
  const f = statusIcons?.frames[kind];
  if (!statusIcons || !f) return false;
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = 64;
  const t = tmp.getContext('2d')!;
  t.drawImage(statusIcons.img, f.x, f.y, f.w, f.h, 0, 0, 64, 64);
  t.globalCompositeOperation = 'source-in'; t.fillStyle = color; t.fillRect(0, 0, 64, 64);
  g.drawImage(tmp, 16, 16, 64, 64);
  return true;
}

/** Huy hiệu tròn của một trạng thái, có số vòng còn lại (hoặc mức độ) ở góc. Icon từ atlas, không dùng emoji. */
export function statusTexture(kind: string, turns?: number, amount?: number): THREE.Texture {
  const key = `${kind}:${turns ?? ''}:${amount ?? ''}:${statusIcons ? 1 : 0}`;
  let t = statusTextures.get(key);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d')!;
  const color = STATUS_COLOR[kind] ?? '#ffffff';
  g.beginPath(); g.arc(48, 48, 42, 0, Math.PI * 2); g.fillStyle = 'rgba(20, 32, 43, .92)'; g.fill();
  g.lineWidth = 6; g.strokeStyle = color; g.stroke();
  g.fillStyle = color; g.strokeStyle = color; g.lineJoin = g.lineCap = 'round';
  if (!drawIcon(g, kind, color)) {
    if (kind === 'shield') {
      g.beginPath(); g.moveTo(48, 20); g.lineTo(70, 29); g.quadraticCurveTo(68, 58, 48, 72); g.quadraticCurveTo(28, 58, 26, 29); g.closePath(); g.fill();
    } else if (STATUS_SHAPE[kind]) {
      const tmp = document.createElement('canvas'); tmp.width = tmp.height = 64;
      const t2 = tmp.getContext('2d')!;
      t2.drawImage(shapeTexture(STATUS_SHAPE[kind]).image as HTMLCanvasElement, 0, 0);
      t2.globalCompositeOperation = 'source-in'; t2.fillStyle = color; t2.fillRect(0, 0, 64, 64);
      g.drawImage(tmp, 20, 20, 56, 56);
    } else {
      const glyph = ({ sleep: 'Zz', slow: '~', silence: 'x', cc_immunity: 'O' } as Record<string, string>)[kind] ?? '?';
      g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph, 48, 50);
    }
  }
  const badge = turns ?? undefined;
  if (badge !== undefined) {
    g.beginPath(); g.arc(74, 74, 17, 0, Math.PI * 2); g.fillStyle = '#ffd34a'; g.fill();
    g.fillStyle = '#1d2b3a'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(badge), 74, 76);
  }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  statusTextures.set(key, t);
  return t;
}

/** Quầng duy trì: vòng sáng dưới chân và vài hạt quay quanh quân. `update` nhận thời gian tính bằng giây. */
export function createAura(kind: string): { node: THREE.Group; update: (t: number) => void; dispose: () => void } | null {
  const a = AURAS[kind];
  if (!a) return null;
  const node = new THREE.Group();
  const geo = new THREE.RingGeometry(0.46, 0.62, 40);
  const ringMat = new THREE.MeshBasicMaterial({ color: a.ring, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(geo, ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
  node.add(ring);
  const materials: THREE.Material[] = [ringMat];
  const motes = Array.from({ length: 6 }, () => {
    const mat = new THREE.SpriteMaterial({ map: shapeTexture(a.shape), color: a.color, transparent: true, depthWrite: false });
    materials.push(mat);
    const sprite = new THREE.Sprite(mat);
    sprite.scale.setScalar(0.22);
    node.add(sprite);
    return sprite;
  });
  const update = (t: number) => {
    ringMat.opacity = 0.55 + Math.sin(t * 4) * 0.25;
    ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
    motes.forEach((s, i) => {
      const angle = t * 1.8 + (i / motes.length) * Math.PI * 2;
      s.position.set(Math.cos(angle) * 0.55, 0.25 + ((t * 0.4 + i * 0.618) % 1) * 0.9, Math.sin(angle) * 0.55);
    });
  };
  update(0);
  return { node, update, dispose: () => { materials.forEach((m) => m.dispose()); geo.dispose(); node.removeFromParent(); } };
}
