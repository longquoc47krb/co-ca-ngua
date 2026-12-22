import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Giấy phép CC BY 4.0 bắt buộc ghi công: dòng hiển thị trong Cài đặt phải khớp với ghi chú của asset.
const root = join(__dirname, '..', '..', '..');
const manifest = JSON.parse(readFileSync(join(root, 'docs', 'assets', 'ASSET_MANIFEST.json'), 'utf8').replace(/^\uFEFF/, ''));
const ui = readFileSync(join(__dirname, '..', 'src', 'ui.tsx'), 'utf8');

describe('ghi công nhạc nền', () => {
  it('Cài đặt có mục bản quyền và khớp ghi chú audio.music', () => {
    const notes: string = manifest.assets.find((a: { id: string }) => a.id === 'audio.music').notes;
    expect(ui).toContain('<CreditsPanel />');
    for (const part of ["title: 'Hyperfun'", "author: 'Kevin MacLeod'", "license: 'Creative Commons: Attribution 4.0'", "licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'", "note: 'Edited and looped for Cờ Cá Ngựa.'"]) expect(ui).toContain(part);
    for (const part of ['Hyperfun', 'Kevin MacLeod', 'Creative Commons: Attribution 4.0', 'https://creativecommons.org/licenses/by/4.0/', 'Edited and looped for Cờ Cá Ngựa.']) expect(notes).toContain(part);
  });
});
