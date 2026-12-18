// Tô màu sprite quân (ghế hoặc áo khoác). Dùng chung cho bàn cờ và ảnh xem trước, không phụ thuộc three.
import { hexToRgb, tintPixels } from '@ccn/assets';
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

const PREVIEW = 128;
/** Ảnh xem trước thu nhỏ; null khi thiếu hoặc tải lỗi. */
export async function piecePreview(id: string, color: string, size = PREVIEW): Promise<string | null> {
  await assetsReady();
  if (!assets.get(id)) return null;
  return assets.load(id, async (f) => {
    const full = await tintedCanvas(f.bytes('main'), f.bytes('tint_mask'), color);
    const small = document.createElement('canvas');
    small.width = small.height = size;
    small.getContext('2d')!.drawImage(full, 0, 0, size, size);
    return small.toDataURL();
  }, `preview:${color}:${size}`);
}
