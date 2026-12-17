// Giải mã asset thành đối tượng three.js. Trả null khi chưa có asset → Board3D giữ placeholder.
import type { LoadedFiles } from '@ccn/assets';
import type { FaceFit } from '@ccn/engine';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assets, assetsReady, atlas, imageUrl } from '../assets';
import { tintedCanvas } from '../pieceArt';

export async function loadModel(id: string): Promise<THREE.Object3D | null> {
  await assetsReady();
  const scene = await assets.load(id, async (f) => (await new GLTFLoader().parseAsync(f.bytes('main'), '')).scene, 'gltf');
  if (!scene) return null;
  const copy = scene.clone(true);
  copy.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return copy;
}

export async function loadTexture(id: string): Promise<THREE.Texture | null> {
  const url = await imageUrl(id);
  if (!url) return null;
  const t = await new THREE.TextureLoader().loadAsync(url).catch(() => null);
  if (t) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Sprite quân cờ đã tô màu (ghế hoặc áo khoác): [quay phải, quay trái]. */
export async function loadPieceTextures(id: string, color: string): Promise<[THREE.Texture, THREE.Texture] | null> {
  await assetsReady();
  return assets.load(id, (f: LoadedFiles) => pieceTextures(f.bytes('main'), f.bytes('tint_mask'), color), `piece:${color}`);
}

async function pieceTextures(mainBytes: ArrayBuffer, maskBytes: ArrayBuffer, color: string): Promise<[THREE.Texture, THREE.Texture]> {
  return mirrored(await tintedCanvas(mainBytes, maskBytes, color));
}

/** Texture [quay phải, quay trái] từ một canvas. */
function mirrored(canvas: HTMLCanvasElement): [THREE.Texture, THREE.Texture] {
  const right = new THREE.CanvasTexture(canvas);
  right.colorSpace = THREE.SRGBColorSpace;
  const left = right.clone();
  left.repeat.x = -1; left.offset.x = 1; left.needsUpdate = true;
  return [right, left];
}

const EMOTE_FRAMES = ['laugh', 'joy', 'cool', 'angry', 'cry', 'thumbs_up', 'fire', 'horse'];

/** Bộ nét mặt của quân, tô màu ghế theo mặt nạ (cách pha theo STYLE_GUIDE): mỗi nét [quay phải, quay trái]. */
export async function loadEmoteTextures(id: string, color: string): Promise<Partial<Record<string, [THREE.Texture, THREE.Texture]>> | null> {
  const sheet = await atlas(id);
  if (!sheet) return null;
  return assets.load(id, async (f: LoadedFiles) => {
    const [main, mask] = await Promise.all(['main', 'tint_mask'].map((role) => createImageBitmap(new Blob([f.bytes(role as 'main')]))));
    const seat = new THREE.Color(color).getStyle().match(/\d+/g)!.map(Number);
    const out: Partial<Record<string, [THREE.Texture, THREE.Texture]>> = {};
    for (const name of EMOTE_FRAMES) {
      const r = sheet.frames[name];
      if (!r) continue;
      const read = (image: ImageBitmap) => {
        const canvas = document.createElement('canvas'); canvas.width = r.w; canvas.height = r.h;
        const g = canvas.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(image, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
        return { canvas, g, data: g.getImageData(0, 0, r.w, r.h) };
      };
      const base = read(main), tint = read(mask).data.data, d = base.data.data;
      for (let i = 0; i < d.length; i += 4) {
        const a = tint[i + 3] / 255;
        if (!a) continue;
        const light = Math.min(1, 135 / 255 + (0.5 * d[i + 2]) / 255);
        for (let c = 0; c < 3; c++) d[i + c] += (seat[c] * light - d[i + c]) * a;
      }
      base.g.putImageData(base.data, 0, 0);
      out[name] = mirrored(base.canvas);
    }
    return out;
  }, `emote:${color}`);
}

/**
 * Lớp nét mặt dùng chung ghép lên sprite của bất kỳ con ngựa nào đã tô màu.
 * Mỗi nét: khung `<tên>_back` (tùy chọn) nằm sau sprite, khung `<tên>` nằm trước.
 */
export async function loadSharedEmoteTextures(overlayId: string, pieceId: string, color: string, face: FaceFit): Promise<Partial<Record<string, [THREE.Texture, THREE.Texture]>> | null> {
  const sheet = await atlas(overlayId);
  if (!sheet) return null;
  const overlay = await assets.load(overlayId, (f: LoadedFiles) => createImageBitmap(new Blob([f.bytes('main')])), 'bitmap');
  if (!overlay) return null;
  return assets.load(pieceId, async (f: LoadedFiles) => {
    const piece = await tintedCanvas(f.bytes('main'), f.bytes('tint_mask'), color);
    const out: Partial<Record<string, [THREE.Texture, THREE.Texture]>> = {};
    for (const name of EMOTE_FRAMES) {
      if (!sheet.frames[name]) continue;
      const canvas = document.createElement('canvas'); canvas.width = piece.width; canvas.height = piece.height;
      const g = canvas.getContext('2d')!;
      const layer = (r: (typeof sheet.frames)[string] | undefined) => {
        if (r) g.drawImage(overlay, r.x, r.y, r.w, r.h, face.x, face.y, piece.width * face.scale, piece.height * face.scale);
      };
      layer(sheet.frames[`${name}_back`]);
      g.drawImage(piece, 0, 0);
      layer(sheet.frames[name]);
      out[name] = mirrored(canvas);
    }
    return out;
  }, `shared-emote:${color}`);
}

/** Một khung của atlas đơn sắc (trắng) làm texture. */
export async function loadFrameTexture(id: string, frame: string): Promise<THREE.Texture | null> {
  const sheet = await atlas(id);
  const r = sheet?.frames[frame];
  if (!sheet || !r) return null;
  const img = new Image();
  img.src = sheet.url;
  await img.decode();
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.shadowColor = '#1d2b3a'; g.shadowBlur = 8;
  g.drawImage(img, r.x, r.y, r.w, r.h, 8, 8, 112, 112);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Huy hiệu ghế (màu + họa tiết) cho người mù màu, gắn lên quân dạng sprite. */
export async function loadBadgeTexture(id: string, emblem: string, color: string, ink: string): Promise<THREE.Texture | null> {
  const sheet = await atlas(id);
  const f = sheet?.frames[emblem];
  if (!sheet || !f) return null;
  const img = new Image();
  img.src = sheet.url;
  await img.decode();
  const S = 128, pad = 26;
  const layer = document.createElement('canvas'); layer.width = layer.height = S;
  const lg = layer.getContext('2d')!;
  lg.drawImage(img, f.x, f.y, f.w, f.h, pad, pad, S - 2 * pad, S - 2 * pad);
  lg.globalCompositeOperation = 'source-in';
  lg.fillStyle = ink; lg.fillRect(0, 0, S, S);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
  const g = canvas.getContext('2d')!;
  g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2);
  g.fillStyle = color; g.fill();
  g.lineWidth = 8; g.strokeStyle = '#fff3cb'; g.stroke();
  g.drawImage(layer, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface Sheet { texture: THREE.Texture; frames: number; fps: number; cols: number; rows: number }
export async function loadSheet(id: string): Promise<Sheet | null> {
  const texture = await loadTexture(id);
  const meta = assets.get(id)?.meta as { width: number; height: number; frameWidth: number; frameHeight: number; frames: number; fps: number } | undefined;
  if (!texture || !meta) return null;
  return { texture, frames: meta.frames, fps: meta.fps, cols: meta.width / meta.frameWidth, rows: meta.height / meta.frameHeight };
}
