// Kiểm thử đầu-cuối: server thật + 2 client socket + 2 bot, chơi trọn một trận.
process.env.CCN_FAST = '1';
process.env.CCN_PERSIST = '0';
process.env.CCN_DATA_DIR = (await import('node:os')).tmpdir() + '/ccn-smoke-' + Date.now();

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { io, type Socket } from 'socket.io-client';
import { chooseMove, makeRng, replay, type ReplayRecord } from '@ccn/engine';

const { startServer } = await import('../src/index.js');
const srv = await startServer(0);
const base = `http://127.0.0.1:${srv.port}`;
const post = async (path: string, body: unknown, token?: string, cookie?: string) => {
  const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
  return { status: r.status, json: (await r.json()) as any, cookie: r.headers.get('set-cookie') };
};

// --- hồ sơ khách + khôi phục ---
const ga = await post('/api/guest', { deviceLabel: 'A' });
const gb = await post('/api/guest', { deviceLabel: 'B' });
assert.equal(ga.json.ok, true);
assert.match(ga.json.recoveryCode, /^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
const refresh = await post('/api/auth/refresh', {}, undefined, ga.cookie!.split(';')[0]);
assert.equal(refresh.json.ok, true, 'refresh');
const reuse = await post('/api/auth/refresh', {}, undefined, ga.cookie!.split(';')[0]); // dùng lại token cũ
assert.equal(reuse.status, 401, 'dùng lại refresh token cũ phải bị từ chối');
const afterReuse = await post('/api/auth/refresh', {}, undefined, refresh.cookie!.split(';')[0]);
assert.equal(afterReuse.status, 401, 'phiên bị thu hồi sau khi phát hiện dùng lại');
const rec = await post('/api/recover/code', { recoveryCode: ga.json.recoveryCode.toLowerCase() });
assert.equal(rec.json.ok, true, 'khôi phục bằng mã');
assert.equal(rec.json.profile.publicId, ga.json.profile.publicId);
const bad = await post('/api/recover/code', { recoveryCode: 'AAAA-AAAA-AAAA-AAAA' });
assert.equal(bad.status, 401);
const pw = await fetch(base + '/api/account/password', { method: 'PUT', headers: { 'content-type': 'application/json', authorization: `Bearer ${rec.json.accessToken}` }, body: JSON.stringify({ newPassword: 'matkhau-du-phong', reauth: { recoveryCode: ga.json.recoveryCode } }) });
assert.equal((await pw.json() as any).ok, true, 'đặt mật khẩu dự phòng');
const byPw = await post('/api/recover/password', { publicId: ga.json.profile.publicId, password: 'matkhau-du-phong' });
assert.equal(byPw.json.ok, true, 'khôi phục bằng mật khẩu');
assert.notEqual(byPw.json.recoveryCode, ga.json.recoveryCode, 'mã mới bắt buộc');
const oldCode = await post('/api/recover/code', { recoveryCode: ga.json.recoveryCode });
assert.equal(oldCode.status, 401, 'mã cũ vô hiệu sau khi đổi');

// --- socket ---
const tokenA: string = byPw.json.accessToken, tokenB: string = gb.json.accessToken;
const emit = <T = any>(s: Socket, ev: string, data: unknown = {}) => new Promise<T>((res) => s.emit(ev, data, res));
const mk = (token: string) => io(base, { auth: { token }, transports: ['websocket'], forceNew: true });
const ready = (s: Socket) => new Promise<Socket>((res, rej) => { s.on('connect', () => res(s)); s.on('connect_error', rej); });

/** Mọi thứ server gửi cho một người chơi không được chứa bẫy hay túi đồ của người khác. */
let hiddenGains = 0;
function checkPrivacy(event: string, p: any, me: number) {
  const view = p?.view;
  if (view) {
    for (const t of view.traps) assert.equal(t.owner, me, `${event}: lộ bẫy`);
    for (const [seat, bag] of Object.entries<string[]>(view.inventory)) if (Number(seat) !== me) assert.ok(bag.every((x) => x === ''), `${event}: lộ túi đồ`);
    assert.ok(!('loot' in view) && !('rng' in view), `${event}: lộ RNG`);
  }
  if (event === 'game:turn') {
    for (const t of p.traps) assert.equal(t.owner, me, 'game:turn: lộ bẫy');
    if (p.seat !== me) assert.deepEqual(p.itemOptions, [], 'game:turn: lộ lựa chọn vật phẩm');
    if (p.draft && p.draft.seat !== me) assert.deepEqual(p.draft.choices, [], 'game:turn: lộ ba lựa chọn của người khác');
  }
  for (const e of p?.events ?? []) {
    if (e.type === 'trap_placed') assert.equal(e.seat, me, 'lộ sự kiện đặt bẫy');
    if (e.type === 'item_draft_created' && e.seat !== me) assert.deepEqual(e.choices, [], 'lộ lựa chọn draft');
    if (e.type === 'item_gained' && e.seat !== me) { assert.equal(e.itemId, null, 'lộ vật phẩm nhặt được'); hiddenGains++; }
    if (e.type === 'item_used' && e.seat !== me) assert.notEqual(e.itemId, 'item.phu_re_cuon', 'lộ việc đặt bẫy');
  }
}

function autoPlayer(s: Socket, label: string, stopAfterEvents = Infinity) {
  const st = { seat: -1, matchId: '', version: 0, seq: Date.now(), state: null as any, events: 0, ended: null as any, seedHash: '', stopped: false };
  const rng = makeRng(label.charCodeAt(0));
  s.onAny((event, payload) => { if (/^(match:|game:)/.test(event)) checkPrivacy(event, payload, st.seat); });
  s.on('match:started', (m) => { st.matchId = m.matchId; st.seedHash = m.seedHash; st.version = m.view.version; st.state = m.view; });
  s.on('room:state', (r) => { const me = r.seats.find((x: any) => x.pid === (label === 'A' ? ga.json.profile.publicId : gb.json.profile.publicId)); if (me) st.seat = me.seat; });
  s.on('game:events', (m) => { st.version = m.version; st.events += m.events.length; if (st.events > stopAfterEvents && !st.stopped) { st.stopped = true; s.disconnect(); } });
  s.on('match:ended', (m) => { st.ended = m; });
  s.on('game:turn', async (t) => {
    if (st.stopped || t.seat !== st.seat) return;
    await new Promise((r) => setTimeout(r, 1));
    const act = (action: object) => emit(s, 'game:action', { matchId: t.matchId, seq: st.seq++, expectedVersion: st.version, action });
    const item = t.itemOptions[0];
    if (t.draft) { if (t.draft.choices.length) await act({ type: 'draft_pick', draftId: t.draft.id, itemId: t.items.length >= 3 ? null : t.draft.choices[0] }); }
    else if (item) await act({ type: 'use_item', slot: item.slot, target: item.targets?.[0], target2: item.targets ? item.targets2?.[item.targets[0]]?.[0] : undefined }); // server gửi lượt mới sau đó
    else if (t.phase === 'ROLL') await act({ type: 'roll' });
    else if (t.legal.length) await act({ type: 'move', pieceId: t.legal[Math.floor(rng() * t.legal.length)] });
    else await act({ type: 'pass' });
  });
  return st;
}
const A = mk(tokenA), B = mk(tokenB);
const sa = autoPlayer(A, 'A'), sb = autoPlayer(B, 'B', 25);
await Promise.all([ready(A), ready(B)]);

const created = await emit(A, 'room:create', { rulePreset: 'nhanh', maxPlayers: 4, characters: true, items: true });
assert.equal(created.ok, true, 'tạo phòng');
const list = await emit(B, 'room:list', {});
assert.ok(list.rooms.some((r: any) => r.inviteCode === created.inviteCode), 'thấy phòng công khai trong danh sách');
const joined = await emit(B, 'room:join', { inviteCode: created.inviteCode.toLowerCase() });
assert.equal(joined.ok, true, 'vào phòng bằng mã');
assert.equal((await emit(B, 'room:addBot', {})).ok, false, 'chỉ chủ phòng thêm máy được');
assert.equal((await emit(A, 'room:addBot', { difficulty: 'easy' })).ok, true);
assert.equal((await emit(A, 'room:addBot', { difficulty: 'medium' })).ok, true);
assert.equal((await emit(A, 'room:addBot', {})).ok, false, 'phòng đầy');
// áo khoác: mã hợp lệ được lưu theo người, mã lạ về mặc định
let lastRoom: any;
A.on('room:state', (r) => { lastRoom = r; });
const outfits = () => [ga, gb].map((g) => lastRoom.seats.find((s: any) => s.pid === g.json.profile.publicId).outfit);
assert.equal((await emit(A, 'room:outfit', { outfitId: 'yellow' })).ok, true);
assert.equal((await emit(B, 'room:outfit', { outfitId: 'khong_co' })).ok, true);
assert.deepEqual(outfits(), ['yellow.flow.kem.scarf', undefined]);
assert.equal((await emit(B, 'room:outfit', { outfitId: 'yellow' })).ok, false, 'hai người không trùng màu áo');
assert.equal((await emit(B, 'room:outfit', { outfitId: 'sky' })).ok, true);
assert.deepEqual(outfits(), ['yellow.flow.kem.scarf', 'sky.flow.kem.scarf'], 'đổi áo một người không đổi áo người khác');
const botSeat = lastRoom.seats.find((s: any) => s.kind === 'bot').seat;
assert.equal((await emit(B, 'room:outfit', { outfitId: 'pink', seat: botSeat })).ok, false, 'chỉ chủ phòng chọn áo cho máy');
assert.equal((await emit(A, 'room:outfit', { outfitId: 'sky', seat: botSeat })).ok, false, 'máy không trùng màu người chơi');
assert.equal((await emit(A, 'room:outfit', { outfitId: 'pink', seat: botSeat })).ok, true);
await new Promise((r) => setTimeout(r, 50));
assert.equal(lastRoom.seats.find((s: any) => s.seat === botSeat).outfit, 'pink.flow.kem.scarf');
assert.equal((await emit(A, 'room:start')).ok, true);
await new Promise((r) => setTimeout(r, 50));
assert.equal((await emit(B, 'room:ready', { ready: true })).ok, true);

const t0 = Date.now();
// B bị ngắt sau ~25 sự kiện, 300ms sau kết nối lại bằng socket mới → phải nhận snapshot và chơi tiếp
while (!sb.stopped && Date.now() - t0 < 60_000) await new Promise((r) => setTimeout(r, 20));
assert.ok(sb.stopped, 'B bị ngắt giữa trận');
await new Promise((r) => setTimeout(r, 300));
const B2 = mk(tokenB);
let gotSnapshot = false;
let rejoined: any;
B2.on('match:started', (m) => { rejoined = m; });
B2.on('match:snapshot', (m) => { gotSnapshot = m.view.version >= 0; });
const sb2 = autoPlayer(B2, 'B');
await ready(B2);
while (!gotSnapshot && Date.now() - t0 < 10_000) await new Promise((r) => setTimeout(r, 20));
assert.ok(gotSnapshot, 'kết nối lại giữa trận nhận được snapshot');
assert.deepEqual(rejoined.seats.map((s: any) => s.outfit).filter(Boolean).sort(), ['pink.flow.kem.scarf', 'sky.flow.kem.scarf', 'yellow.flow.kem.scarf'], 'kết nối lại giữ áo khoác');
while (!sa.ended && Date.now() - t0 < 240_000) await new Promise((r) => setTimeout(r, 100));
assert.ok(sa.ended, 'trận kết thúc');
assert.equal(sa.ended.ranking.length, 4);
assert.ok(hiddenGains > 0, 'trận phải có người khác nhặt vật phẩm thì phép kiểm tra mới có nghĩa');

const hist = await fetch(base + '/api/history', { headers: { authorization: `Bearer ${tokenA}` } }).then((r) => r.json() as any);
assert.equal(hist.matches.length, 1, 'có lịch sử trận');

// cam kết seed đầu trận khớp seed công bố cuối trận; bản ghi lưu lại phát ra đúng thứ hạng
assert.equal(createHash('sha256').update(sa.ended.seed).digest('hex'), sa.seedHash, 'seedHash khớp seed');
const full = await fetch(base + `/api/history/${sa.ended.matchId}`, { headers: { authorization: `Bearer ${tokenA}` } }).then((r) => r.json() as any);
assert.deepEqual(replay(full.match as ReplayRecord).ranking, sa.ended.ranking, 'phát lại đúng thứ hạng');

console.log(`OK: trận ${sa.ended.matchId.slice(0, 8)} kết thúc, ${sa.events} sự kiện, hạng`, sa.ended.ranking.join('>'), `(${((Date.now() - t0) / 1000).toFixed(1)}s)`);
// rời phòng giữa chừng hay sau trận đều phải được báo, để màn hình về sảnh
let left = false;
A.on('room:none', () => { left = true; });
assert.equal((await emit(A, 'room:leave')).ok, true);
await new Promise((r) => setTimeout(r, 100));
assert.ok(left, 'người rời phòng nhận được room:none');
A.close(); B.close(); B2.close(); void sb2;
await srv.close();
process.exit(0);
