import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { AssetManager, atlasCss, sheetFrame, tintPixels, type AssetEntry } from '../src';

const sha = (b: ArrayBuffer | Buffer) => createHash('sha256').update(new Uint8Array(b)).digest('hex');
const body = new TextEncoder().encode('hello').buffer as ArrayBuffer;
const entry = (over: Partial<AssetEntry> = {}): AssetEntry => ({
  id: 'ui.x', version: 1, status: 'READY', type: 'image',
  files: [{ role: 'main', path: 'ui/x/v1/x.png', bytes: 5, sha256: sha(body) }], ...over,
});
function make(assets: AssetEntry[], data: ArrayBuffer = body) {
  const fetch = vi.fn(async () => ({ ok: true, status: 200, arrayBuffer: async () => data }));
  const m = new AssetManager({ baseUrl: '/a/', fetch, digest: async (b) => sha(b) });
  m.setManifest({ contractVersion: '1.0', assets });
  return { m, fetch };
}
const size = (f: { bytes(r: 'main'): ArrayBuffer }) => f.bytes('main').byteLength;

describe('AssetManager', () => {
  it('tải trước: báo tiến độ, gọi lại chỉ tải file còn thiếu, giải mã không tải lần nữa', async () => {
    let down = true;
    const fetch = vi.fn(async () => ({ ok: !down, status: down ? 503 : 200, arrayBuffer: async () => body }));
    const m = new AssetManager({ baseUrl: '/a/', fetch, digest: async (b) => sha(b) });
    m.setManifest({ contractVersion: '1.1', assets: [entry()] });
    const id = m.ids()[0];
    expect(await m.prefetch([id, 'khong.co'])).toEqual([id]);
    down = false;
    const seen: number[] = [];
    expect(await m.prefetch([id], { onProgress: (loaded) => seen.push(loaded) })).toEqual([]);
    expect(seen).toEqual([0, body.byteLength]);
    expect(await m.load(id, size)).toBe(body.byteLength);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('chỉ dùng asset READY hoặc APPROVED', () => {
    const { m } = make([entry(), entry({ id: 'ui.wip', status: 'WIP' }), entry({ id: 'ui.ok', status: 'APPROVED' })]);
    expect([m.get('ui.x'), m.get('ui.wip'), m.get('ui.ok')].map(Boolean)).toEqual([true, false, true]);
  });

  it('bỏ qua manifest khác bản chính của contract', () => {
    const { m } = make([]);
    m.setManifest({ contractVersion: '2.0', assets: [entry()] });
    expect(m.get('ui.x')).toBeNull();
  });

  it('tải một lần cho mỗi phiên bản, URL có hash', async () => {
    const { m, fetch } = make([entry()]);
    expect(await Promise.all([m.load('ui.x', size), m.load('ui.x', size)])).toEqual([5, 5]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(m.url('ui.x')).toBe(`/a/ui/x/v1/x.png?v=${sha(body).slice(0, 12)}`);
  });

  it('thiếu asset → null và ghi nhận một lần', async () => {
    const { m } = make([]);
    expect(await m.load('ui.none', size)).toBeNull();
    await m.load('ui.none', size);
    expect(m.problems).toEqual([{ id: 'ui.none', reason: 'missing' }]);
  });

  it('loadFile chỉ tải đúng một file (OGG hoặc MP3 dự phòng), kiểm tra hash và cache', async () => {
    const audio = entry({ id: 'audio.x', type: 'audio', files: [
      { role: 'main', path: 'audio/x/v1/a.ogg', bytes: 5, sha256: sha(body) },
      { role: 'fallback', path: 'audio/x/v1/a.mp3', bytes: 5, sha256: sha(body) },
    ] });
    const { m, fetch } = make([audio]);
    const mp3 = (fs: { role: string }[]) => fs.find((f) => f.role === 'fallback') as any;
    expect((await m.loadFile('audio.x', mp3))?.byteLength).toBe(5);
    await m.loadFile('audio.x', mp3);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('a.mp3'));
    expect(await m.loadFile('audio.x', () => undefined)).toBeNull();
    expect(await m.loadFile('audio.none', mp3)).toBeNull();
  });

  it('loadFile: sai sha256 → null, ghi nhận lỗi', async () => {
    const audio = entry({ id: 'audio.x', files: [{ role: 'main', path: 'audio/x/v1/a.ogg', bytes: 5, sha256: sha(body) }] });
    const { m } = make([audio], new TextEncoder().encode('HELLO').buffer as ArrayBuffer);
    expect(await m.loadFile('audio.x', (fs) => fs[0])).toBeNull();
    expect(m.problems[0].reason).toBe('load-failed');
  });

  it('file bị sửa (sai sha256) → null', async () => {
    const { m } = make([entry()], new TextEncoder().encode('HELLO').buffer as ArrayBuffer);
    expect(await m.load('ui.x', size)).toBeNull();
    expect(m.problems[0].reason).toBe('load-failed');
  });
});

describe('xử lý ảnh', () => {
  it('chỉ tô vùng mask và giữ độ sáng', () => {
    const main = new Uint8ClampedArray([200, 200, 200, 255, 10, 20, 30, 255]);
    const mask = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    tintPixels(main, mask, [255, 0, 0]);
    expect([...main]).toEqual([200, 0, 0, 255, 10, 20, 30, 255]);
  });

  it('khung spritesheet và CSS atlas', () => {
    expect(sheetFrame(1024, 256, 256, 5)).toEqual({ x: 256, y: 256, w: 256, h: 256 });
    expect(atlasCss({ x: 896, y: 0, w: 128, h: 128 }, { width: 1024, height: 1024 })).toEqual({ size: '800% 800%', position: '100% 0%' });
  });
});

describe('manifest thật của Codex', () => {
  const root = new URL('../../../', import.meta.url);
  const file = new URL('docs/assets/ASSET_MANIFEST.json', root);
  it.runIf(existsSync(file))('mọi asset dùng được đều tải qua được AssetManager', async () => {
    const manifest = JSON.parse(readFileSync(file, 'utf8'));
    const m = new AssetManager({
      baseUrl: '',
      digest: async (b) => sha(b),
      fetch: async (url) => {
        const buf = readFileSync(new URL('assets/runtime/' + url.split('?')[0], root));
        return { ok: true, status: 200, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer };
      },
    });
    m.setManifest(manifest);
    for (const a of manifest.assets) if (m.get(a.id)) await m.load(a.id, () => true);
    expect(m.problems).toEqual([]);
  });
});
