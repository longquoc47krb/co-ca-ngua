import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join, resolve } from 'node:path';

const dataDir = resolve(process.env.CCN_DATA_DIR ?? join(process.cwd(), 'data'));
mkdirSync(dataDir, { recursive: true });

function loadSecret(): string {
  if (process.env.CCN_SECRET) return process.env.CCN_SECRET;
  const f = join(dataDir, 'secret.key');
  if (existsSync(f)) return readFileSync(f, 'utf8').trim();
  const s = randomBytes(32).toString('hex');
  writeFileSync(f, s, { mode: 0o600 });
  return s;
}

/** CCN_FAST=1: rút ngắn mọi độ trễ (dùng cho test tự động) */
const fast = process.env.CCN_FAST === '1';

/** Nơi lưu: `--store=json|db` thắng `CCN_STORE`; không đặt thì có DATABASE_URL là dùng database. */
function databaseUrlFor(store = process.argv.find((a) => a.startsWith('--store='))?.slice(8) ?? (process.env.CCN_STORE?.trim() || undefined)): string | undefined {
  const url = process.env.DATABASE_URL?.trim() || undefined;
  if (store === undefined) return url;
  if (store === 'json') return undefined;
  if (store !== 'db') throw new Error(`CCN_STORE phải là "json" hoặc "db", không phải "${store}"`);
  if (!url) throw new Error('Chế độ db cần DATABASE_URL');
  return url;
}

/**
 * Chạy trên máy chủ thật (Render đặt `RENDER=true`, hoặc `NODE_ENV=production`) mà thiếu `DATABASE_URL` thì dữ liệu chỉ nằm trong file trên ổ đĩa của container và mất mỗi lần deploy.
 * Trả về thông báo lỗi nếu cấu hình như vậy, không thì null. Chủ động chọn file (`CCN_STORE=json` hoặc `--store=json`), tắt lưu (`CCN_PERSIST=0`) hoặc `CCN_ALLOW_FILE_STORE=1` thì bỏ qua.
 */
export function storageProblem(env: NodeJS.ProcessEnv, argv: string[], hasDatabaseUrl: boolean): string | null {
  const hosted = env.RENDER === 'true' || env.NODE_ENV === 'production';
  const store = argv.find((a) => a.startsWith('--store='))?.slice(8) ?? (env.CCN_STORE?.trim() || undefined);
  if (!hosted || hasDatabaseUrl || env.CCN_PERSIST === '0' || store === 'json' || env.CCN_ALLOW_FILE_STORE === '1') return null;
  return 'Thiếu DATABASE_URL trên máy chủ thật: dữ liệu sẽ chỉ lưu vào file trong container và mất mỗi lần deploy hoặc restart. Hãy đặt DATABASE_URL (chuỗi Session pooler của Supabase) trong Environment của Render. Nếu cố ý lưu file thì đặt CCN_STORE=json.';
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  host: process.env.HOST ?? '0.0.0.0',
  dataDir,
  secret: loadSecret(),
  corsOrigin: process.env.CCN_CORS_ORIGIN ?? true,
  accessTtlSec: 15 * 60,
  refreshTtlSec: 30 * 24 * 3600,
  fast,
  /** nhân độ trễ hoạt ảnh / bot */
  delay: (ms: number) => (fast ? Math.max(1, Math.round(ms * 0.02)) : ms),
  readyCheckSec: fast ? 3 : 15,
  graceSec: fast ? 2 : 60,
  closedSec: fast ? 2 : 30,
  /** đứng sau proxy (Railway, Vercel rewrite): lấy IP thật từ X-Forwarded-For để rate limit đúng người */
  trustProxy: process.env.CCN_TRUST_PROXY === '1',
  /** Swagger UI tại /docs; CCN_DOCS=0 để tắt */
  docs: process.env.CCN_DOCS !== '0',
  persist: process.env.CCN_PERSIST !== '0',
  /** chuỗi kết nối Postgres (Supabase: Project Settings → Database → Connection string, chế độ Session pooler) */
  databaseUrl: databaseUrlFor(),
};
