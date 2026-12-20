import type { AssetEntry, AssetFile, FileRole, Manifest } from './types';

export const SUPPORTED_CONTRACT = 1;

/** Dữ liệu một asset đã tải và kiểm tra: loader biến nó thành texture, model, v.v. */
export interface LoadedFiles {
  entry: AssetEntry;
  /** file đầu tiên có role này (hoặc file thứ index) */
  bytes(role: FileRole, index?: number): ArrayBuffer;
}

export type Problem = { id: string; reason: 'missing' | 'load-failed'; detail?: string };

export interface AssetManagerOptions {
  baseUrl: string; // ví dụ "/game-assets/"
  fetch?: (url: string) => Promise<{ ok: boolean; status: number; arrayBuffer(): Promise<ArrayBuffer> }>;
  /** trả về hex SHA-256; không có (trang http ngoài localhost) thì chỉ kiểm tra số byte */
  digest?: (data: ArrayBuffer) => Promise<string>;
  onProblem?: (p: Problem) => void;
}

const defaultDigest = globalThis.crypto?.subtle
  ? async (data: ArrayBuffer) =>
      [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', data))].map((b) => b.toString(16).padStart(2, '0')).join('')
  : undefined;

/**
 * Game chỉ hỏi theo Asset ID. Chỉ asset READY/APPROVED được dùng; thiếu hoặc hỏng thì trả null
 * để nơi gọi giữ placeholder — không bao giờ ném lỗi làm hỏng trận.
 */
export class AssetManager {
  private entries = new Map<string, AssetEntry>();
  private cache = new Map<string, Promise<unknown>>();
  private reported = new Set<string>();
  readonly problems: Problem[] = [];
  /** đã đọc được manifest (mạng lỗi thì false, gọi loadManifest lại được) */
  manifestLoaded = false;
  private downloads = new Map<string, Promise<ArrayBuffer>>();

  constructor(private opts: AssetManagerOptions) {}

  setManifest(manifest: unknown): void {
    this.entries.clear();
    const m = manifest as Partial<Manifest> | null;
    if (!m || Number(String(m.contractVersion).split('.')[0]) !== SUPPORTED_CONTRACT || !Array.isArray(m.assets)) return;
    for (const a of m.assets) {
      const usable = a && (a.status === 'READY' || a.status === 'APPROVED');
      if (usable && Array.isArray(a.files) && a.files.some((f) => f.role === 'main')) this.entries.set(a.id, a);
    }
  }

  async loadManifest(): Promise<void> {
    try {
      const res = await this.fetcher(this.opts.baseUrl + 'manifest.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.setManifest(JSON.parse(new TextDecoder().decode(await res.arrayBuffer())));
      this.manifestLoaded = true;
    } catch (e) {
      this.report({ id: 'manifest', reason: 'load-failed', detail: String(e) });
    }
  }

  get(id: string): AssetEntry | null {
    return this.entries.get(id) ?? null;
  }

  /** URL có ?v=hash để cache trình duyệt/service worker không trả bản cũ */
  url(id: string, role: FileRole = 'main', index = 0): string | null {
    const f = this.entries.get(id)?.files.filter((x) => x.role === role)[index];
    return f ? this.fileUrl(f) : null;
  }

  /** Tải + giải mã một lần cho mỗi id@version. `kind` tách các cách giải mã khác nhau của cùng asset. */
  load<T>(id: string, decode: (files: LoadedFiles) => Promise<T> | T, kind = 'default'): Promise<T | null> {
    const entry = this.entries.get(id);
    if (!entry) {
      this.report({ id, reason: 'missing' });
      return Promise.resolve(null);
    }
    const key = `${id}@${entry.version}#${kind}`;
    let p = this.cache.get(key) as Promise<T | null> | undefined;
    if (!p) {
      p = this.fetchAll(entry).then(decode).catch((e) => {
        this.cache.delete(key); // lần sau thử lại
        this.report({ id, reason: 'load-failed', detail: String(e) });
        return null;
      });
      this.cache.set(key, p);
    }
    return p;
  }

  /** Nạp trước vào cache HTTP; asset còn lại được tải khi cần (lazy). */
  async preload(ids: string[]): Promise<void> {
    await Promise.all(ids.map((id) => (this.entries.has(id) ? this.load(id, () => true, 'preload') : null)));
  }

  clear(): void {
    this.cache.clear();
  }

  private fetcher(url: string) {
    return (this.opts.fetch ?? ((u: string) => fetch(u)))(url);
  }

  private fileUrl(f: AssetFile) {
    return `${this.opts.baseUrl}${f.path}?v=${f.sha256.slice(0, 12)}`;
  }

  ids(): string[] {
    return [...this.entries.keys()];
  }

  /**
   * Tải trọn các asset (đúng kích thước và sha256) và giữ lại, để lần giải mã sau không tải nữa.
   * Trả về ID tải hỏng; ID không có trong manifest thì bỏ qua (đã có placeholder).
   */
  async prefetch(ids: string[], opts: { pick?: (f: AssetFile, id: string) => boolean; onProgress?: (loaded: number, total: number) => void; parallel?: number } = {}): Promise<string[]> {
    const queue = [...new Set(ids)].flatMap((id) => (this.entries.get(id)?.files ?? []).filter((f) => opts.pick?.(f, id) ?? true).map((f) => ({ id, f })));
    const total = queue.reduce((n, x) => n + x.f.bytes, 0);
    const failed = new Set<string>();
    let loaded = 0, next = 0;
    opts.onProgress?.(0, total);
    await Promise.all(Array.from({ length: Math.min(opts.parallel ?? 6, queue.length) }, async () => {
      while (next < queue.length) {
        const { id, f } = queue[next++];
        try {
          await this.fetchVerified(f);
          loaded += f.bytes;
          opts.onProgress?.(loaded, total);
        } catch (e) {
          failed.add(id);
          this.report({ id, reason: 'load-failed', detail: String(e) });
        }
      }
    }));
    return [...failed];
  }

  /** Mỗi file chỉ tải một lần; trả bản sao vì bộ giải mã âm thanh lấy mất buffer. */
  private async fetchVerified(f: AssetFile): Promise<ArrayBuffer> {
    const url = this.fileUrl(f);
    let p = this.downloads.get(url);
    if (!p) {
      this.downloads.set(url, (p = this.download(f)));
      p.catch(() => this.downloads.delete(url));
    }
    return (await p).slice(0);
  }

  /** Tải một file và kiểm tra kích thước, sha256. */
  private async download(f: AssetFile): Promise<ArrayBuffer> {
    const digest = this.opts.digest ?? defaultDigest;
    const res = await this.fetcher(this.fileUrl(f));
    if (!res.ok) throw new Error(`HTTP ${res.status} ${f.path}`);
    const buf = await res.arrayBuffer();
    if (buf.byteLength !== f.bytes) throw new Error(`sai kích thước ${f.path}`);
    if (digest && (await digest(buf)) !== f.sha256) throw new Error(`sai sha256 ${f.path}`);
    return buf;
  }

  /**
   * Tải đúng một file của asset (đã kiểm tra), cache theo id@version và đường dẫn. Dùng cho âm thanh:
   * mỗi âm chỉ tải một định dạng thay vì cả OGG lẫn MP3. Trả null nếu thiếu asset, không có file hợp lệ, hoặc tải hỏng.
   */
  loadFile(id: string, pick: (files: AssetFile[]) => AssetFile | undefined): Promise<ArrayBuffer | null> {
    const entry = this.entries.get(id);
    if (!entry) {
      this.report({ id, reason: 'missing' });
      return Promise.resolve(null);
    }
    const f = pick(entry.files);
    if (!f) return Promise.resolve(null);
    const key = `${id}@${entry.version}:${f.path}`;
    let p = this.cache.get(key) as Promise<ArrayBuffer | null> | undefined;
    if (!p) {
      p = this.fetchVerified(f).catch((e) => {
        this.cache.delete(key);
        this.report({ id, reason: 'load-failed', detail: String(e) });
        return null;
      });
      this.cache.set(key, p);
    }
    return p;
  }

  private async fetchAll(entry: AssetEntry): Promise<LoadedFiles> {
    const data = await Promise.all(entry.files.map(async (f) => ({ role: f.role, buf: await this.fetchVerified(f) })));
    return {
      entry,
      bytes(role, index = 0) {
        const hit = data.filter((d) => d.role === role)[index];
        if (!hit) throw new Error(`${entry.id}: thiếu file role ${role}`);
        return hit.buf;
      },
    };
  }

  private report(p: Problem) {
    const key = `${p.id}:${p.reason}`;
    if (this.reported.has(key)) return;
    this.reported.add(key);
    this.problems.push(p);
    this.opts.onProblem?.(p);
  }
}
