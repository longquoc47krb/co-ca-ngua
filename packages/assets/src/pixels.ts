import type { Frame } from './types';

/**
 * Tô màu người chơi: ở chỗ mask trắng, nhân màu ghế với độ sáng của ảnh gốc (contract: vùng tô là xám sáng).
 * main và mask là RGBA cùng kích thước; main được sửa tại chỗ.
 */
export function tintPixels(main: Uint8ClampedArray, mask: Uint8ClampedArray, color: [number, number, number]): void {
  if (main.length !== mask.length) throw new Error('main và tint_mask khác kích thước');
  for (let i = 0; i < main.length; i += 4) {
    const k = (mask[i] / 255) * (mask[i + 3] / 255);
    if (k === 0) continue;
    for (let c = 0; c < 3; c++) main[i + c] = main[i + c] * (1 - k) + ((main[i + c] * color[c]) / 255) * k;
  }
}

export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Khung thứ i của spritesheet, đi từ trái sang phải rồi xuống hàng. */
export function sheetFrame(sheetWidth: number, frameWidth: number, frameHeight: number, i: number): Frame {
  const cols = Math.floor(sheetWidth / frameWidth);
  return { x: (i % cols) * frameWidth, y: Math.floor(i / cols) * frameHeight, w: frameWidth, h: frameHeight };
}

/** Giá trị CSS để cắt một khung atlas bằng mask/background, không phụ thuộc kích thước hiển thị. */
export function atlasCss(frame: Frame, atlas: { width: number; height: number }) {
  const pos = (v: number, total: number, size: number) => (total === size ? 0 : (v / (total - size)) * 100);
  return {
    size: `${(atlas.width / frame.w) * 100}% ${(atlas.height / frame.h) * 100}%`,
    position: `${pos(frame.x, atlas.width, frame.w)}% ${pos(frame.y, atlas.height, frame.h)}%`,
  };
}
