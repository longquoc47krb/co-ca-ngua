// Kiểm tra Asset Contract (docs/assets/ASSET_CONTRACT.md). Không phụ thuộc thư viện ngoài.
// Dùng: node scripts/validate-assets.mjs [thư mục gốc repo]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? '.');
const errors = [];
const fail = (msg) => errors.push(msg);
const load = (f) => JSON.parse(readFileSync(join(root, 'docs/assets', f), 'utf8'));

const ID = /^(board|piece|character|prop|ui|vfx|background|audio)(\.[a-z0-9_]+)+$/;
const REQUEST_FIELDS = ['id', 'category', 'description', 'visualReference', 'format', 'resolution', 'aspectRatio',
  'cameraAngle', 'anchor', 'animation', 'colorCustomization', 'budget', 'priority', 'milestone', 'acceptanceCriteria', 'status'];
const REQUEST_STATUS = ['DRAFT', 'REQUESTED', 'INTEGRATED', 'CANCELLED'];
const ASSET_STATUS = ['WIP', 'READY', 'APPROVED', 'DEPRECATED'];
const TYPES = ['image', 'atlas', 'spritesheet', 'model', 'audio'];

const reqDoc = load('ASSET_REQUESTS.json');
// Chưa có manifest (Codex chưa phát hành gì) là hợp lệ. Bản phụ (1.x) tương thích ngược.
const manifest = existsSync(join(root, 'docs/assets/ASSET_MANIFEST.json'))
  ? load('ASSET_MANIFEST.json')
  : { contractVersion: reqDoc.contractVersion, assets: [] };
const major = (v) => String(v).split('.')[0];
if (major(reqDoc.contractVersion) !== major(manifest.contractVersion)) fail('contractVersion của requests và manifest không tương thích');

const requests = new Map();
for (const r of reqDoc.requests) {
  const at = `request ${r.id}`;
  for (const f of REQUEST_FIELDS) if (r[f] === undefined || r[f] === '') fail(`${at}: thiếu ${f}`);
  if (!ID.test(r.id)) fail(`${at}: ID sai định dạng`);
  else if (r.category !== r.id.split('.')[0]) fail(`${at}: category không khớp ID`);
  if (requests.has(r.id)) fail(`${at}: trùng ID`);
  if (!REQUEST_STATUS.includes(r.status)) fail(`${at}: status lạ ${r.status}`);
  if (!(r.budget?.maxBytes > 0)) fail(`${at}: budget.maxBytes phải > 0`);
  requests.set(r.id, r);
}

const runtime = join(root, 'assets/runtime');
const seen = new Set();
let ready = 0;
for (const a of manifest.assets) {
  const at = `asset ${a.id}`;
  if (seen.has(a.id)) fail(`${at}: trùng ID trong manifest`);
  seen.add(a.id);
  const r = requests.get(a.id);
  if (!r) fail(`${at}: không có request tương ứng`);
  if (!Number.isInteger(a.version) || a.version < 1) fail(`${at}: version phải là số nguyên ≥ 1`);
  if (!ASSET_STATUS.includes(a.status)) fail(`${at}: status lạ ${a.status}`);
  if (!TYPES.includes(a.type)) fail(`${at}: type lạ ${a.type}`);
  if (!Array.isArray(a.files)) { fail(`${at}: thiếu files`); continue; }
  const usable = a.status === 'READY' || a.status === 'APPROVED';
  if (!usable) continue;
  ready++;
  if (r?.status === 'DRAFT') fail(`${at}: request còn DRAFT, chưa được phép phát hành`);
  if (!a.files.some((f) => f.role === 'main')) fail(`${at}: thiếu file role "main"`);
  let total = 0;
  for (const f of a.files) {
    const full = resolve(runtime, f.path ?? '');
    if (!full.startsWith(runtime + sep)) { fail(`${at}: path ra ngoài assets/runtime: ${f.path}`); continue; }
    if (!existsSync(full)) { fail(`${at}: không thấy file ${f.path}`); continue; }
    const buf = readFileSync(full);
    total += buf.length;
    if (buf.length !== f.bytes) fail(`${at}: bytes sai ở ${f.path} (thực tế ${buf.length})`);
    if (createHash('sha256').update(buf).digest('hex') !== f.sha256) fail(`${at}: sha256 sai ở ${f.path}`);
  }
  if (r?.budget?.maxBytes && total > r.budget.maxBytes) fail(`${at}: vượt budget ${total} > ${r.budget.maxBytes} byte`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} lỗi`);
  process.exit(1);
}
console.log(`OK: ${requests.size} request, ${manifest.assets.length} asset trong manifest, ${ready} sẵn sàng`);
