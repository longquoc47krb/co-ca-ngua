import { createHmac, randomBytes, scryptSync, timingSafeEqual, randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { config } from './config.js';
import type { SessionRow, Store, UserRow } from './store.js';

const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const sign = (data: string) => createHmac('sha256', config.secret).update(data).digest('base64url');

export interface AccessClaims { uid: string; sid: string; exp: number }

export function makeAccessToken(uid: string, sid: string): string {
  const payload = b64(JSON.stringify({ uid, sid, exp: Math.floor(Date.now() / 1000) + config.accessTtlSec }));
  return `${payload}.${sign(payload)}`;
}
export function verifyAccessToken(token: string | undefined): AccessClaims | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expect = sign(payload);
  if (sig.length !== expect.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  try {
    const c = JSON.parse(Buffer.from(payload, 'base64url').toString()) as AccessClaims;
    return c.exp > Date.now() / 1000 ? c : null;
  } catch { return null; }
}

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32
function randomBase32(n: number): string {
  const bytes = randomBytes(n);
  let s = '';
  for (let i = 0; i < n; i++) s += ALPHABET[bytes[i] % 32];
  return s;
}
export function newRecoveryCode(): string {
  const raw = randomBase32(16);
  return raw.match(/.{4}/g)!.join('-');
}
export function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
}
export const recoveryKey = (code: string) => createHmac('sha256', config.secret).update('rc:' + normalizeCode(code)).digest('hex');

function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') };
}
function checkPassword(u: UserRow, password: string): boolean {
  if (!u.passwordHash || !u.passwordSalt) return false;
  const h = scryptSync(password, u.passwordSalt, 64);
  const want = Buffer.from(u.passwordHash, 'hex');
  return h.length === want.length && timingSafeEqual(h, want);
}
const hashToken = (t: string) => createHmac('sha256', config.secret).update('rt:' + t).digest('hex');

const NAMES_A = ['Ngựa', 'Tuấn Mã', 'Thiên Lý', 'Ô Truy', 'Bạch Mã', 'Xích Thố', 'Hắc Mã', 'Kim Mã'];
const NAMES_B = ['Con', 'Nhanh', 'Dũng', 'Vàng', 'Lửa', 'Gió', 'Mây', 'Sương'];
const randomName = () =>
  `${NAMES_A[Math.floor(Math.random() * NAMES_A.length)]} ${NAMES_B[Math.floor(Math.random() * NAMES_B.length)]} ${Math.floor(Math.random() * 900 + 100)}`;

export interface PublicProfile {
  publicId: string;
  displayName: string;
  hasPassword: boolean;
  recoveryConfirmed: boolean;
  recoveryLast4: string;
  createdAt: number;
  stats: UserRow['stats'];
}
export const profileOf = (u: UserRow): PublicProfile => ({
  publicId: u.publicId,
  displayName: u.displayName,
  hasPassword: !!u.passwordHash,
  recoveryConfirmed: u.recoveryConfirmed,
  recoveryLast4: u.recoveryLast4,
  createdAt: u.createdAt,
  stats: u.stats,
});

// giới hạn tần suất đơn giản theo IP + khóa
const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > max;
}

const COOKIE = 'ccn_rt';

export interface AuthHooks {
  onSessionRevoked: (sessionId: string) => void;
}

export function registerAuth(app: FastifyInstance, store: Store, hooks: AuthHooks) {
  const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, path: '/api', maxAge: config.refreshTtlSec, secure: false };

  function newSession(user: UserRow, req: FastifyRequest, reply: FastifyReply, deviceLabel?: string) {
    const refresh = `${randomUUID()}.${randomBytes(24).toString('base64url')}`;
    const s: SessionRow = {
      id: refresh.split('.')[0],
      userId: user.id,
      refreshHash: hashToken(refresh),
      deviceLabel: (deviceLabel ?? '').slice(0, 40) || 'Thiết bị mới',
      userAgent: String(req.headers['user-agent'] ?? '').slice(0, 160),
      createdAt: Date.now(),
      lastSeen: Date.now(),
      revoked: false,
    };
    store.addSession(s);
    reply.setCookie(COOKIE, refresh, cookieOpts);
    return { session: s, accessToken: makeAccessToken(user.id, s.id) };
  }

  function authed(req: FastifyRequest, reply: FastifyReply): { user: UserRow; session: SessionRow } | null {
    const h = String(req.headers.authorization ?? '');
    const claims = verifyAccessToken(h.startsWith('Bearer ') ? h.slice(7) : undefined);
    const session = claims && store.getSession(claims.sid);
    const user = claims && store.getUser(claims.uid);
    if (!claims || !session || session.revoked || !user) {
      reply.code(401).send({ ok: false, code: 'UNAUTHORIZED', message: 'Cần đăng nhập lại' });
      return null;
    }
    return { user, session };
  }

  const fail = (reply: FastifyReply, status: number, code: string, message: string) =>
    reply.code(status).send({ ok: false, code, message });

  function parse<T extends z.ZodTypeAny>(schema: T, body: unknown, reply: FastifyReply): z.infer<T> | null {
    const r = schema.safeParse(body ?? {});
    if (!r.success) { fail(reply, 400, 'BAD_REQUEST', 'Dữ liệu không hợp lệ'); return null; }
    return r.data;
  }

  function issueRecovery(user: UserRow): string {
    const code = newRecoveryCode();
    store.setRecoveryKey(user, recoveryKey(code), normalizeCode(code).slice(-4));
    return code;
  }

  // ---- khách ----
  app.post('/api/guest', async (req, reply) => {
    if (limited(`guest:${req.ip}`, 20, 3600_000)) return fail(reply, 429, 'RATE_LIMITED', 'Tạo hồ sơ quá nhiều, thử lại sau');
    const body = parse(z.object({ deviceLabel: z.string().max(40).optional() }), req.body, reply);
    if (!body) return;
    const user: UserRow = {
      id: randomUUID(),
      publicId: `CN-${randomBase32(6)}`,
      displayName: randomName(),
      recoveryKey: '',
      recoveryLast4: '',
      recoveryConfirmed: false,
      pwFails: 0,
      pwLockUntil: 0,
      createdAt: Date.now(),
      stats: { games: 0, wins: 0, captures: 0 },
    };
    const code = newRecoveryCode();
    user.recoveryKey = recoveryKey(code);
    user.recoveryLast4 = normalizeCode(code).slice(-4);
    store.addUser(user);
    const { accessToken } = newSession(user, req, reply, body.deviceLabel);
    return { ok: true, accessToken, profile: profileOf(user), recoveryCode: code };
  });

  app.post('/api/auth/refresh', async (req, reply) => {
    const token = (req.cookies as Record<string, string | undefined>)[COOKIE];
    if (!token) return fail(reply, 401, 'UNAUTHORIZED', 'Không có phiên');
    const sid = token.split('.')[0];
    const session = store.getSession(sid);
    if (!session || session.revoked) return fail(reply, 401, 'UNAUTHORIZED', 'Phiên đã hết hạn');
    const h = hashToken(token);
    if (h !== session.refreshHash) {
      if (h === session.prevRefreshHash) { // dùng lại token cũ → thu hồi cả phiên
        session.revoked = true; store.touchSession(); hooks.onSessionRevoked(session.id);
      }
      return fail(reply, 401, 'UNAUTHORIZED', 'Phiên không hợp lệ');
    }
    if (Date.now() - session.createdAt > config.refreshTtlSec * 1000) return fail(reply, 401, 'UNAUTHORIZED', 'Phiên đã hết hạn');
    const user = store.getUser(session.userId);
    if (!user) return fail(reply, 401, 'UNAUTHORIZED', 'Hồ sơ không tồn tại');
    const next = `${session.id}.${randomBytes(24).toString('base64url')}`;
    session.prevRefreshHash = session.refreshHash;
    session.refreshHash = hashToken(next);
    session.lastSeen = Date.now();
    store.touchSession();
    reply.setCookie(COOKIE, next, cookieOpts);
    return { ok: true, accessToken: makeAccessToken(user.id, session.id), profile: profileOf(user) };
  });

  app.post('/api/auth/logout', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    const body = parse(z.object({ allDevices: z.boolean().optional() }), req.body, reply); if (!body) return;
    const targets = body.allDevices ? store.sessionsOf(a.user.id) : [a.session];
    for (const s of targets) { s.revoked = true; hooks.onSessionRevoked(s.id); }
    store.touchSession();
    reply.clearCookie(COOKIE, { path: '/api' });
    return { ok: true };
  });

  app.get('/api/me', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    return { ok: true, profile: profileOf(a.user) };
  });

  app.put('/api/account/name', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    const body = parse(z.object({ displayName: z.string().trim().min(2).max(24) }), req.body, reply); if (!body) return;
    a.user.displayName = body.displayName;
    store.touchUser();
    return { ok: true, profile: profileOf(a.user) };
  });

  // ---- mã khôi phục ----
  app.post('/api/recovery/confirm', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    const body = parse(z.object({ last4: z.string().min(4).max(8) }), req.body, reply); if (!body) return;
    if (normalizeCode(body.last4).slice(-4) !== a.user.recoveryLast4) return fail(reply, 400, 'MISMATCH', '4 ký tự cuối không khớp');
    a.user.recoveryConfirmed = true;
    store.touchUser();
    return { ok: true, profile: profileOf(a.user) };
  });

  const reauthSchema = z.union([z.object({ recoveryCode: z.string() }), z.object({ password: z.string() })]);
  function reauthOk(user: UserRow, reauth: z.infer<typeof reauthSchema>): boolean {
    if ('recoveryCode' in reauth) return recoveryKey(reauth.recoveryCode) === user.recoveryKey;
    return checkPassword(user, reauth.password);
  }

  app.post('/api/recovery/rotate', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    const body = parse(z.object({ reauth: reauthSchema }), req.body, reply); if (!body) return;
    if (limited(`rot:${a.user.id}`, 5, 600_000)) return fail(reply, 429, 'RATE_LIMITED', 'Thử quá nhiều lần');
    if (!reauthOk(a.user, body.reauth)) return fail(reply, 403, 'REAUTH_FAILED', 'Xác thực lại không đúng');
    return { ok: true, recoveryCode: issueRecovery(a.user), profile: profileOf(a.user) };
  });

  app.post('/api/recover/code', async (req, reply) => {
    if (limited(`rc:${req.ip}`, 10, 600_000)) return fail(reply, 429, 'RATE_LIMITED', 'Thử quá nhiều lần, đợi một lát');
    const body = parse(z.object({ recoveryCode: z.string().min(8).max(40), deviceLabel: z.string().max(40).optional() }), req.body, reply);
    if (!body) return;
    const user = store.userByRecoveryKey(recoveryKey(body.recoveryCode));
    if (!user) return fail(reply, 401, 'RECOVERY_FAILED', 'Không tìm thấy hồ sơ với mã này'); // thông báo không tiết lộ lý do
    const { accessToken } = newSession(user, req, reply, body.deviceLabel);
    return { ok: true, accessToken, profile: profileOf(user) };
  });

  app.post('/api/recover/password', async (req, reply) => {
    if (limited(`rp:${req.ip}`, 10, 600_000)) return fail(reply, 429, 'RATE_LIMITED', 'Thử quá nhiều lần, đợi một lát');
    const body = parse(z.object({ publicId: z.string().max(20), password: z.string().min(1).max(100), deviceLabel: z.string().max(40).optional() }), req.body, reply);
    if (!body) return;
    const user = store.userByPublicId(body.publicId.trim().toUpperCase());
    const generic = () => fail(reply, 401, 'RECOVERY_FAILED', 'Mã hồ sơ hoặc mật khẩu không đúng');
    if (!user || !user.passwordHash) { scryptSync('x', 'y', 64); return generic(); }
    if (user.pwLockUntil > Date.now()) return fail(reply, 429, 'LOCKED', 'Hồ sơ tạm khóa đăng nhập bằng mật khẩu, thử lại sau 15 phút');
    if (!checkPassword(user, body.password)) {
      user.pwFails += 1;
      if (user.pwFails >= 5) { user.pwLockUntil = Date.now() + 15 * 60_000; user.pwFails = 0; }
      store.touchUser();
      return generic();
    }
    user.pwFails = 0;
    const code = issueRecovery(user); // mã mới bắt buộc, mã cũ vô hiệu
    const { accessToken } = newSession(user, req, reply, body.deviceLabel);
    return { ok: true, accessToken, profile: profileOf(user), recoveryCode: code };
  });

  app.put('/api/account/password', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    const body = parse(z.object({ newPassword: z.string().min(8).max(100).nullable(), reauth: reauthSchema }), req.body, reply);
    if (!body) return;
    if (limited(`pw:${a.user.id}`, 8, 600_000)) return fail(reply, 429, 'RATE_LIMITED', 'Thử quá nhiều lần');
    if (!reauthOk(a.user, body.reauth)) return fail(reply, 403, 'REAUTH_FAILED', 'Xác thực lại không đúng');
    if (body.newPassword === null) { a.user.passwordHash = undefined; a.user.passwordSalt = undefined; }
    else { const { salt, hash } = hashPassword(body.newPassword); a.user.passwordHash = hash; a.user.passwordSalt = salt; }
    store.touchUser();
    return { ok: true, profile: profileOf(a.user) };
  });

  // ---- thiết bị ----
  app.get('/api/account/sessions', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    return {
      ok: true,
      sessions: store.sessionsOf(a.user.id).map((s) => ({
        id: s.id, deviceLabel: s.deviceLabel, userAgent: s.userAgent, lastSeen: s.lastSeen, createdAt: s.createdAt, current: s.id === a.session.id,
      })),
    };
  });
  app.delete('/api/account/sessions/:id', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    const s = store.getSession((req.params as { id: string }).id);
    if (!s || s.userId !== a.user.id) return fail(reply, 404, 'NOT_FOUND', 'Không có thiết bị này');
    s.revoked = true; store.touchSession(); hooks.onSessionRevoked(s.id);
    return { ok: true };
  });

  // ---- lịch sử ----
  app.get('/api/history', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    return {
      ok: true,
      matches: store.historyOf(a.user.id).map(({ actions: _a, ...h }) => h),
    };
  });
  app.get('/api/history/:id', async (req, reply) => {
    const a = authed(req, reply); if (!a) return;
    const h = store.historyById((req.params as { id: string }).id);
    if (!h || !h.players.some((p) => p.userId === a.user.id)) return fail(reply, 404, 'NOT_FOUND', 'Không có trận này');
    return { ok: true, match: h };
  });
}
