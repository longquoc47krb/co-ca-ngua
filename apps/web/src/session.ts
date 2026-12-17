import { targetProg, type Seat, type StampedEvent } from '@ccn/engine';
import { api, connectSocket, deviceLabel, emit, getSocket, nextSeq, refreshToken, setToken, type Profile } from './net';
import { enqueue, resetPlayback } from './playback';
import { sfx } from './sound';
import { mySeatOf, useGame, type MatchEnded, type MatchMeta, type PieceLite, type RoomView, type TurnInfo } from './store';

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

function applySnapshot(view: any, meta?: MatchMeta, conn?: { seat: number; status: string }[]) {
  resetPlayback();
  const pieces: PieceLite[] = view.pieces.map((p: any) => ({ id: p.id, seat: p.seat, prog: p.prog }));
  const patch: any = { pieces, version: view.version, eventSeq: view.eventSeq, diceValue: null, snap: (get() as any).snap + 1 };
  if (meta) patch.match = meta;
  if (conn) patch.conn = Object.fromEntries(conn.map((c) => [c.seat, c.status]));
  set(patch);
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

  s.on('room:state', (r: RoomView) => {
    const prev = get().room;
    set({ room: r });
    if (r.status === 'LOBBY' && (prev?.status === 'CLOSED' || prev?.status === 'PLAYING')) set({ match: null, result: null, turn: null, pieces: [] });
  });
  s.on('room:none', () => set({ room: null, match: null, result: null, turn: null }));
  s.on('room:kicked', (m: { reason?: string }) => {
    set({ room: null, match: null, result: null });
    get().say(m.reason ? `Bạn bị đưa ra khỏi phòng: ${m.reason}` : 'Bạn đã bị mời ra khỏi phòng');
  });

  s.on('match:started', (m: MatchMeta & { view: any }) => {
    const { view, ...meta } = m;
    set({ result: null, log: [], turn: null, banner: null });
    applySnapshot(view, meta as MatchMeta, meta.seats.map((x) => ({ seat: x.seat, status: x.status })));
  });
  s.on('match:snapshot', (m: any) => applySnapshot(m.view, undefined, m.seats));
  s.on('game:turn', (t: TurnInfo & { matchId: string }) => {
    set({ turn: { seat: t.seat, phase: t.phase, dice: t.dice, legal: t.legal, deadline: t.deadline, round: t.round } });
    if (t.seat === mySeatOf(get()) && t.phase === 'ROLL') sfx.turn();
  });
  s.on('game:events', (m: { version: number; fromSeq: number; events: StampedEvent[] }) => {
    const st = get();
    const fresh = m.events.filter((e) => e.seq > st.eventSeq);
    if (fresh.length === 0) return;
    if (fresh[0].seq !== st.eventSeq + 1) { void resync(); return; }
    set({ eventSeq: fresh[fresh.length - 1].seq, version: m.version });
    enqueue(fresh);
  });
  s.on('player:connection', (c: { seat: number; status: string }) => set((st) => ({ conn: { ...st.conn, [c.seat]: c.status } })));
  s.on('match:ended', (e: MatchEnded) => {
    const finish = () => (get().busy ? setTimeout(finish, 200) : set({ result: e, turn: null }));
    finish();
  });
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
async function act(action: { type: 'roll' } | { type: 'move'; pieceId: number }) {
  const m = get().match;
  if (!m) return;
  const r = await emit('game:action', { matchId: m.matchId, seq: nextSeq(), expectedVersion: get().version, action });
  if (!r.ok) {
    sfx.error();
    if (r.code === 'STALE_VERSION') void resync();
    else if (r.code !== 'NOT_YOUR_TURN') get().say(r.message ?? 'Không thực hiện được');
  }
}
export const roll = () => act({ type: 'roll' });
export const move = (pieceId: number) => act({ type: 'move', pieceId });

/** prog đích của một quân theo luật hiện tại (để hiện vòng đích trước khi xác nhận) */
export function targetOf(pieceId: number): number | null {
  const st = get();
  if (!st.match || !st.turn?.dice) return null;
  const piece = st.pieces.find((p) => p.id === pieceId);
  if (!piece) return null;
  return targetProg({ config: st.match.ruleConfig, mapId: st.match.mapId, pieces: st.pieces } as any, piece as any, st.turn.dice);
}

export const mySeat = (): Seat | null => mySeatOf(get());
