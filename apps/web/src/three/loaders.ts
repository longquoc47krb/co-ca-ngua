// Giải mã asset thành đối tượng three.js. Trả null khi chưa có asset → Board3D giữ placeholder.
import { hexToRgb, tintPixels, type LoadedFiles } from '@ccn/assets';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assets, assetsReady, atlas, imageUrl } from '../assets';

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

async function pixels(buf: ArrayBuffer): Promise<{ canvas: HTMLCanvasElement; data: ImageData }> {
  const bmp = await createImageBitmap(new Blob([buf]));
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width; canvas.height = bmp.height;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  return { canvas, data: g.getImageData(0, 0, bmp.width, bmp.height) };
}

/** Sprite quân cờ đã tô màu ghế: [quay phải, quay trái]. */
export async function loadPieceTextures(id: string, color: string): Promise<[THREE.Texture, THREE.Texture] | null> {
  await assetsReady();
  return assets.load(id, (f: LoadedFiles) => pieceTextures(f.bytes('main'), f.bytes('tint_mask'), color), `piece:${color}`);
}

/**
 * Quân tạm khi manifest chưa có asset quân: cắt từ ảnh ngựa nguồn của Codex
 * (apps/web/scripts/make-piece-placeholder.py). Asset READY/APPROVED luôn được ưu tiên hơn.
 */
export async function loadPlaceholderPiece(color: string): Promise<[THREE.Texture, THREE.Texture] | null> {
  const get = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
    return res.arrayBuffer();
  };
  const [main, mask] = await Promise.all([get('/placeholder/piece.main.webp'), get('/placeholder/piece.mask.png')]);
  return pieceTextures(main, mask, color);
}

async function pieceTextures(mainBytes: ArrayBuffer, maskBytes: ArrayBuffer, color: string): Promise<[THREE.Texture, THREE.Texture]> {
  const main = await pixels(mainBytes);
  const mask = await pixels(maskBytes);
  tintPixels(main.data.data, mask.data.data, hexToRgb(color));
  main.canvas.getContext('2d')!.putImageData(main.data, 0, 0);
  const right = new THREE.CanvasTexture(main.canvas);
  right.colorSpace = THREE.SRGBColorSpace;
  const left = right.clone();
  left.repeat.x = -1; left.offset.x = 1; left.needsUpdate = true;
  return [right, left];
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
