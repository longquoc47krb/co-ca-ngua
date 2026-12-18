import { io, type Socket } from 'socket.io-client';

export interface Profile {
  publicId: string; displayName: string; hasPassword: boolean; recoveryConfirmed: boolean; recoveryLast4: string; createdAt: number;
  stats: { games: number; wins: number; captures: number };
}

let accessToken: string | null = null;
export const getToken = () => accessToken;
export const setToken = (t: string | null) => { accessToken = t; };

export async function api<T = any>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const r = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  if (!r) return { ok: false, code: 'NETWORK', message: 'Không kết nối được máy chủ. Bạn vẫn chơi offline được.' } as T;
  if (r.status === 401 && retry && accessToken && !path.startsWith('/api/auth/refresh')) {
    if (await refreshToken()) return api<T>(method, path, body, false);
  }
  const json = await r.json().catch(() => ({ ok: false, code: 'NETWORK', message: 'Không đọc được phản hồi' }));
  return json as T;
}

let inflight: Promise<Profile | null> | null = null;
/** Gộp các lần gọi đồng thời: refresh token xoay vòng, gọi hai lần với cùng một token sẽ bị coi là dùng lại và thu hồi phiên. */
export function refreshToken(): Promise<Profile | null> {
  inflight ??= doRefresh().finally(() => { inflight = null; });
  return inflight;
}
async function doRefresh(): Promise<Profile | null> {
  const r = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => null);
  if (!r || !r.ok) return null;
  const j = await r.json();
  if (!j.ok) return null;
  accessToken = j.accessToken;
  return j.profile as Profile;
}

export const deviceLabel = () => {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Thiết bị';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Trình duyệt';
  return `${os} · ${br}`;
};

/** Socket.IO không đi qua rewrite của Vercel được: nối thẳng máy chủ game khi đặt VITE_SOCKET_URL (bản deploy), để trống khi dev (đi qua proxy Vite). */
const SOCKET_URL: string | undefined = (import.meta.env.VITE_SOCKET_URL as string | undefined)?.trim() || undefined;

let socket: Socket | null = null;
export const getSocket = () => socket;
export function connectSocket(): Socket {
  socket?.disconnect();
  socket = io(SOCKET_URL, { auth: (cb) => cb({ token: accessToken }), transports: ['websocket', 'polling'], reconnectionDelayMax: 3000 });
  return socket;
}

/** seq tăng đơn điệu qua cả các lần kết nối lại (server bỏ qua seq ≤ seq cuối đã nhận) */
let seq = Date.now();
export const nextSeq = () => ++seq;

export function emit<T = any>(event: string, data: unknown = {}): Promise<T> {
  return new Promise((resolve) => {
    if (!socket?.connected) return resolve({ ok: false, code: 'OFFLINE', message: 'Mất kết nối máy chủ' } as T);
    const timer = setTimeout(() => resolve({ ok: false, code: 'TIMEOUT', message: 'Máy chủ không phản hồi' } as T), 8000);
    socket.emit(event, data, (r: T) => { clearTimeout(timer); resolve(r); });
  });
}
