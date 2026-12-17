import { targetProg, type Action, type StampedEvent } from '@ccn/engine';
import { api, connectSocket, deviceLabel, emit, getSocket, nextSeq, refreshToken, setToken, type Profile } from './net';
import { applySnapshot, onConnection, onEnded, onEvents, onMatchStarted, onTurn } from './feed';
import { localAction, stopLocal } from './local';
import { resetPlayback } from './playback';
import { sfx } from './sound';
import { useGame, type RoomView } from './store';

const set = useGame.setState;
const get = useGame.getState;
let refreshTimer: ReturnType<typeof setInterval> | undefined;

let bootP: Promise<void> | null = null;
export function boot() {
  bootP ??= (async () => {
    const p = await refreshToken();
    set({ profile: p, booted: true });
    if (p) startSession();
  })();
  return bootP;
}

function startRefreshLoop() {
  clearInterval(refreshTimer);
  refreshTimer = setInterval(() => { void refreshToken().then((p) => p && set({ profile: p })); }, 10 * 60 * 1000);
}

export async function createGuest(): Promise<string | null> {
  const r = await api('POST', '/api/guest', { deviceLabel: deviceLabel() });
  if (!r.ok) return r.message ?? 'Không tạo được hồ sơ';
  setToken(r.accessToken);
  set({ profile: r.profile, pendingRecovery: r.recoveryCode });
  startSession();
  return null;
}

export async function recoverWithCode(code: string): Promise<string | null> {
  const r = await api('POST', '/api/recover/code', { recoveryCode: code, deviceLabel: deviceLabel() });
  if (!r.ok) return r.message ?? 'Không khôi phục được';
  setToken(r.accessToken);
  set({ profile: r.profile });
  startSession();
  return null;
}

export async function recoverWithPassword(publicId: string, password: string): Promise<string | null> {
  const r = await api('POST', '/api/recover/password', { publicId, password, deviceLabel: deviceLabel() });
  if (!r.ok) return r.message ?? 'Không khôi phục được';
  setToken(r.accessToken);
  set({ profile: r.profile, pendingRecovery: r.recoveryCode });
  startSession();
  return null;
}

export async function logout(all = false) {
  await api('POST', '/api/auth/logout', { allDevices: all });
  getSocket()?.disconnect();
  clearInterval(refreshTimer);
  setToken(null);
  resetPlayback();
  set({ profile: null, room: null, match: null, result: null, pieces: [], turn: null, ui: { ...get().ui, profileOpen: false } });
}

export function startSession() {
  const s = connectSocket();
  startRefreshLoop();

  s.on('connect', () => set({ connected: true }));
  s.on('disconnect', () => set({ connected: false }));
  s.on('connect_error', async (err) => {
    if (err.message === 'UNAUTHORIZED') {
      const p = await refreshToken();
      if (p) { set({ profile: p }); s.connect(); } else { set({ profile: null }); }
    }
  });

  // đang chơi offline thì thông điệp trận online không được đè lên trận trên máy
  const online = <T,>(fn: (x: T) => void) => (x: T) => { if (!get().localSeats) fn(x); };
  s.on('room:state', (r: RoomView) => {
    const prev = get().room;
    set({ room: r });
    if (!get().localSeats && r.status === 'LOBBY' && (prev?.status === 'CLOSED' || prev?.status === 'PLAYING')) set({ match: null, result: null, turn: null, pieces: [] });
  });
  s.on('room:none', () => { set({ room: null }); if (!get().localSeats) set({ match: null, result: null, turn: null }); });
  s.on('room:kicked', (m: { reason?: string }) => {
    set({ room: null });
    if (!get().localSeats) set({ match: null, result: null });
    get().say(m.reason ? `Bạn bị đưa ra khỏi phòng: ${m.reason}` : 'Bạn đã bị mời ra khỏi phòng');
  });

  s.on('match:started', online(onMatchStarted));
  s.on('match:snapshot', online((m: any) => applySnapshot(m.view, undefined, m.seats)));
  s.on('game:turn', online(onTurn));
  s.on('game:events', online((m: { version: number; events: StampedEvent[] }) => onEvents(m, () => void resync())));
  s.on('player:connection', online(onConnection));
  s.on('match:ended', online(onEnded));
  s.on('chat:message', (m) => set((st) => ({ chat: [...st.chat.slice(-80), m] })));
  s.on('emote:show', (m: { seat: number; emoteId: number }) => {
    const id = Math.random();
    set((st) => ({ emotes: [...st.emotes, { ...m, id }] }));
    setTimeout(() => set((st) => ({ emotes: st.emotes.filter((x) => x.id !== id) })), 2200);
  });
}

export async function resync() {
  const m = get().match;
  if (!m) return;
  const r = await emit('match:resync', { matchId: m.matchId, lastEventSeq: get().eventSeq });
  if (r.ok) applySnapshot(r.view, r.meta, r.seats);
}

// ---------- hành động ----------
async function act(action: Action) {
  if (action.type === 'forfeit' || action.type === 'timeup') return;
  const m = get().match;
  if (!m) return;
  if (get().localSeats) {
    const seat = get().turn?.seat;
    if (seat !== undefined && localAction(seat, get().version, action)?.ok === false) sfx.error();
    return;
  }
  const r = await emit('game:action', { matchId: m.matchId, seq: nextSeq(), expectedVersion: get().version, action });
  if (!r.ok) {
    sfx.error();
    if (r.code === 'STALE_VERSION') void resync();
    else if (r.code !== 'NOT_YOUR_TURN') get().say(r.message ?? 'Không thực hiện được');
  }
}
export const roll = () => act({ type: 'roll' });
export const move = (pieceId: number) => act({ type: 'move', pieceId });
export const pass = () => act({ type: 'pass' });
export const castSkill = (target?: number) => { set({ targeting: null }); return act({ type: 'use_skill', target }); };
export const playItem = (slot: number, target?: number) => { set({ targeting: null }); return act({ type: 'use_item', slot, target }); };

/** prog đích của một quân theo luật hiện tại (để hiện vòng đích trước khi xác nhận) */
export function targetOf(pieceId: number): number | null {
  const st = get();
  if (!st.match || !st.turn?.dice) return null;
  const piece = st.pieces.find((p) => p.id === pieceId);
  if (!piece) return null;
  return targetProg({ config: st.match.ruleConfig, mapId: st.match.mapId, pieces: st.pieces, effects: st.turn.shields.map((x) => ({ kind: 'shield', ...x })) } as any, piece as any, st.turn.dice);
}

/** Rời trận offline; nếu có hồ sơ thì nối lại để đồng bộ phòng online. */
export function leaveLocal() {
  stopLocal();
  if (get().profile) startSession();
}
