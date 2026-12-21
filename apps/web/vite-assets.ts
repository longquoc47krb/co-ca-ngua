// Phục vụ asset của Codex dưới /game-assets/ (dev) và chép vào dist (build). Chỉ file của asset READY/APPROVED.
import { existsSync, readFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const runtime = resolve(root, 'assets/runtime');
const manifestFile = resolve(root, 'docs/assets/ASSET_MANIFEST.json');
const MIME: Record<string, string> = { '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };

interface Entry { id: string; status: string; files: { role: string; path: string; sha256: string }[]; meta?: { sizes?: number[] } }
function readAssets(): { text: string; usable: Entry[] } {
  const text = existsSync(manifestFile) ? readFileSync(manifestFile, 'utf8') : '{"contractVersion":"1.1","assets":[]}';
  const usable = (JSON.parse(text).assets as Entry[]).filter((a) => a.status === 'READY' || a.status === 'APPROVED');
  return { text, usable };
}
const inside = (path: string) => {
  const full = resolve(runtime, path);
  return full.startsWith(runtime + sep) && existsSync(full) ? full : null;
};

/** Icon PWA cần URL cố định (manifest.webmanifest là file tĩnh): /icons/app-<size>.webp */
function appIcons(usable: Entry[]): Record<string, string> {
  const icon = usable.find((a) => a.id === 'ui.app_icon');
  const mains = icon?.files.filter((f) => f.role === 'main') ?? [];
  return Object.fromEntries((icon?.meta?.sizes ?? []).flatMap((size, i) => (mains[i] ? [[`icons/app-${size}.webp`, mains[i].path]] : [])));
}

/** Áo khoác chỉ tải khi mở bảng chọn hoặc khi có người mặc, tư thế cut-in chỉ tải cho nhân vật có trong trận (rồi được cache): tải sẵn cả bộ sẽ vượt ngân sách nạp ban đầu. */
function onDemand(usable: Entry[]): Set<string> {
  const theme = JSON.parse(readFileSync(resolve(root, 'packages/content/packs/theme.san-dinh.json'), 'utf8')) as { outfits: { asset: string }[] };
  const characters = JSON.parse(readFileSync(resolve(root, 'packages/content/packs/characters.json'), 'utf8')) as Record<string, unknown>;
  const poses = JSON.stringify(characters).match(/character\.c\d+\.cutin_pose/g) ?? [];
  // lớp của băng lời bình chỉ tải khi sắp cần
  const announcer = usable.filter((a) => a.id.startsWith('ui.announcer_layers_') || a.id.startsWith('ui.item_banner_')).map((a) => a.id);
  const ids = new Set([...theme.outfits.map((o) => o.asset), ...poses, ...announcer]);
  return new Set(usable.filter((a) => ids.has(a.id)).flatMap((a) => a.files.map((f) => `game-assets/${f.path}`)));
}

/** Danh sách file để service worker tải sẵn: nhờ đó chơi offline được ngay từ lần mở đầu tiên. */
export function precacheList(): Plugin {
  return {
    name: 'ccn-precache',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const hashes = new Map<string, string>(readAssets().usable.flatMap((a) => a.files.map((f) => [`game-assets/${f.path}`, f.sha256.slice(0, 12)] as const)));
      const skip = onDemand(readAssets().usable);
      const files = Object.keys(bundle).filter((name) => !skip.has(name)).map((name) => (hashes.has(name) ? `/${name}?v=${hashes.get(name)}` : `/${name}`));
      this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(['/', '/manifest.webmanifest', ...files]) });
    },
  };
}

export function gameAssets(): Plugin {
  return {
    name: 'ccn-game-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0]).slice(1);
        const isAsset = url.startsWith('game-assets/');
        if (!isAsset && !url.startsWith('icons/')) return next();
        const { text, usable } = readAssets(); // đọc lại mỗi lần: Codex giao asset mới chỉ cần tải lại trang
        if (url === 'game-assets/manifest.json') {
          res.setHeader('Content-Type', 'application/json');
          return res.end(text);
        }
        const path = isAsset ? url.slice('game-assets/'.length) : appIcons(usable)[url];
        const allowed = usable.some((a) => a.files.some((f) => f.path === path));
        const full = allowed && path ? inside(path) : null;
        if (!full) { res.statusCode = 404; return res.end(); }
        res.setHeader('Content-Type', MIME[extname(full)] ?? 'application/octet-stream');
        res.end(readFileSync(full));
      });
    },
    generateBundle() {
      const { text, usable } = readAssets();
      const emit = (fileName: string, path: string) => {
        const full = inside(path);
        if (!full) this.error(`Manifest trỏ tới file không tồn tại: ${path}`);
        this.emitFile({ type: 'asset', fileName, source: readFileSync(full!) });
      };
      this.emitFile({ type: 'asset', fileName: 'game-assets/manifest.json', source: text });
      for (const a of usable) for (const f of a.files) emit(`game-assets/${f.path}`, f.path);
      for (const [name, path] of Object.entries(appIcons(usable))) emit(name, path);
    },
  };
}
