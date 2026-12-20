// Tô màu sprite quân (ghế hoặc áo khoác). Dùng chung cho bàn cờ và ảnh xem trước, không phụ thuộc three.
import { hexToRgb, tintPixels, type LoadedFiles } from '@ccn/assets';
import type { PieceSource } from '@ccn/engine';
import { assets, assetsReady } from './assets';

async function pixels(buf: ArrayBuffer): Promise<{ canvas: HTMLCanvasElement; data: ImageData }> {
  const bmp = await createImageBitmap(new Blob([buf]));
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width; canvas.height = bmp.height;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  return { canvas, data: g.getImageData(0, 0, bmp.width, bmp.height) };
}

export async function tintedCanvas(mainBytes: ArrayBuffer, maskBytes: ArrayBuffer, color: string): Promise<HTMLCanvasElement> {
  const main = await pixels(mainBytes);
  const mask = await pixels(maskBytes);
  tintPixels(main.data.data, mask.data.data, hexToRgb(color));
  main.canvas.getContext('2d')!.putImageData(main.data, 0, 0);
  return main.canvas;
}

/** Ghép các lớp đã tô màu; null khi thiếu hoặc tải lỗi một lớp. Chỉ giữ file tải về, không giữ canvas. */
export async function composePiece(layers: PieceSource['layers']): Promise<HTMLCanvasElement | null> {
  await assetsReady();
  let out: HTMLCanvasElement | null = null;
  for (const { asset, color } of layers) {
    if (!assets.get(asset)) return null;
    const f = await assets.load(asset, (files: LoadedFiles) => files, 'files');
    if (!f) return null;
    const canvas = await tintedCanvas(f.bytes('main'), f.bytes('tint_mask'), color);
    if (out) out.getContext('2d')!.drawImage(canvas, 0, 0);
    else out = canvas;
  }
  return out;
}

export const layersKey = (layers: PieceSource['layers']) => layers.map((l) => `${l.asset}=${l.color}`).join('|');

/** Nhớ kết quả theo khóa; kết quả rỗng hoặc lỗi thì lần sau làm lại. */
export function memo<T>(cache: Map<string, Promise<T | null>>, key: string, make: () => Promise<T | null>): Promise<T | null> {
  let p = cache.get(key);
  if (!p) {
    p = make().catch(() => null).then((v) => { if (v === null) cache.delete(key); return v; });
    cache.set(key, p);
  }
  return p;
}

const PREVIEW = 128;
const previews = new Map<string, Promise<string | null>>();
/** Ảnh xem trước thu nhỏ; null khi thiếu hoặc tải lỗi. */
export function piecePreview(layers: PieceSource['layers'], size = PREVIEW): Promise<string | null> {
  return memo(previews, `${size}:${layersKey(layers)}`, async () => {
    const full = await composePiece(layers);
    if (!full) return null;
    const small = document.createElement('canvas');
    small.width = small.height = size;
    small.getContext('2d')!.drawImage(full, 0, 0, size, size);
    return small.toDataURL();
  });
}
