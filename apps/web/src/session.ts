import { targetFor, type Action, type StampedEvent } from '@ccn/engine';
import { api, connectSocket, deviceLabel, emit, getSocket, nextSeq, refreshToken, setToken, type Profile } from './net';
import { onPing } from './team/pings';
import { applySnapshot, onConnection, onEnded, onEvents, onMatchStarted, onTurn } from './feed';
import { localAction, stopLocal } from './local';
import { bindFriends, joinPendingInvite, rememberInviteLink } from './friendsStore';
import { savedOutfit } from './outfit';
import { resetPlayback } from './playback';
import { sfx } from './sound';
import { EMOTES, PHRASES } from './ui';
import { activeDie, useGame, type RoomView } from './store';
import type { TurnInfo } from '@ccn/protocol';

const set = useGame.setState;
const get = useGame.getState;
let refreshTimer: ReturnType<typeof setInterval> | undefined;

let bootP: Promise<void> | null = null;
export function boot() {
  rememberInviteLink();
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

let outfitSentTo: string | null = null;
/** Vào phòng mới thì gửi áo khoác đã chọn trên máy này; server giữ nó qua kết nối lại và đấu lại. */
function offerOutfit(r: RoomView) {
  const mine = r.seats.find((s) => s.pid === get().profile?.publicId);
  if (r.status !== 'LOBBY' || !mine || outfitSentTo === r.roomId) return;
  outfitSentTo = r.roomId;
  const outfitId = savedOutfit(0);
  if (outfitId && !mine.outfit) void emit('room:outfit', { outfitId });
}

export function startSession() {
  const s = connectSocket();
  startRefreshLoop();

  s.on('connect', () => { set({ connected: true }); joinPendingInvite(); });
  bindFriends(s);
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
    offerOutfit(r);
    if (!get().localSeats && r.status === 'LOBBY' && (prev?.status === 'CLOSED' || prev?.status === 'PLAYING')) set({ match: null, result: null, turn: null, pieces: [] });
  });
  s.on('room:none', () => {
    set({ room: null });
    if (get().localSeats) return;
    resetPlayback(); // bỏ hoạt ảnh còn dở của trận vừa rời
    set({ match: null, result: null, turn: null, pieces: [] });
  });
  s.on('room:kicked', (m: { reason?: string }) => {
    set({ room: null });
    if (!get().localSeats) set({ match: null, result: null });
    get().say(m.reason ? `Bạn bị đưa ra khỏi phòng: ${m.reason}` : 'Bạn đã bị mời ra khỏi phòng');
  });

  s.on('match:started', online(onMatchStarted));
  s.on('match:snapshot', online((m: any) => applySnapshot(m.view, undefined, m.seats)));
  // hạn giờ tính theo đồng hồ máy này: đồng hồ điện thoại có thể lệch máy chủ
  s.on('game:turn', online((t: TurnInfo) => {
    if (t.msLeft == null) return onTurn(t);
    const deadline = Date.now() + t.msLeft;
    onTurn({ ...t, deadline, draft: t.draft && t.draft.deadline ? { ...t.draft, deadline } : t.draft });
  }));
  s.on('game:events', online((m: { version: number; events: StampedEvent[] }) => onEvents(m, () => void resync())));
  s.on('player:connection', online(onConnection));
  s.on('match:ended', online(onEnded));
  s.on('chat:message', (m) => set((st) => ({ chat: [...st.chat.slice(-80), { ...m, at: Date.now() }] }))); // giờ nhận ở máy này để xếp chung với diễn biến
  s.on('ping:show', onPing);
  s.on('emote:show', (m: { seat: number; emoteId: number }) => {
    const id = Math.random();
    sfx.emote();
    // bong bóng trên thẻ người chơi có thể nằm ngoài màn hình nhỏ, nên ghi thêm một dòng vào khung trò chuyện
    set((st) => ({
      emotes: [...st.emotes, { ...m, id }],
      chat: [...st.chat.slice(-80), { seat: m.seat, name: st.match?.seats.find((x) => x.seat === m.seat)?.name ?? 'Người chơi', text: m.emoteId < 8 ? '[' + EMOTES[m.emoteId]?.[1] + ']' : (PHRASES[m.emoteId - 8] ?? ''), at: Date.now() }],
    }));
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
export const pickDraft = (draftId: string, itemId: string | null, replaceSlot?: number) => act({ type: 'draft_pick', draftId, itemId, replaceSlot });
/** viên đang chọn; `undefined` = đi bằng tổng */
function chosenDie(): number | undefined {
  const { turn, dieChoice } = get();
  if (!turn) return undefined;
  const die = activeDie(turn, dieChoice);
  return die === 'sum' ? undefined : die;
}
export const move = (pieceId: number) => {
  const die = chosenDie();
  set({ dieChoice: null });
  return act({ type: 'move', pieceId, die });
};
export const pass = () => act({ type: 'pass' });
export const pickFate = (index: number) => act({ type: 'pick_fate', index });
export const castSkill = (target?: number, target2?: number) => { set({ targeting: null, firstTarget: null }); return act({ type: 'use_skill', target, target2 }); };
export const playItem = (slot: number, target?: number, target2?: number) => { set({ targeting: null, firstTarget: null }); return act({ type: 'use_item', slot, target, target2 }); };
export const buyItem = (itemId: string) => act({ type: 'buy_item', itemId });
export const discardItem = (slot: number) => { set({ targeting: null, firstTarget: null }); return act({ type: 'discard_item', slot }); };
/** Chọn một quân hoặc một mặt xúc xắc cho kỹ năng / vật phẩm đang ngắm. */
export function chooseTarget(value: number) {
  const { targeting, firstTarget, turn } = get();
  if (targeting === null) return;
  const option = targeting === 'skill' ? turn?.skill : turn?.itemOptions.find((o) => o.slot === targeting);
  const use = (a: number, b?: number) => void (targeting === 'skill' ? castSkill(a, b) : playItem(targeting, a, b));
  if (!option?.targets2) use(value);
  else if (firstTarget === null) set({ firstTarget: value });
  else use(firstTarget, value);
}

/** prog đích của một quân theo luật hiện tại (để hiện vòng đích trước khi xác nhận) */
export function targetOf(pieceId: number): number | null {
  const st = get();
  if (!st.match || !st.turn?.dice || !st.turn.natural) return null;
  const piece = st.pieces.find((p) => p.id === pieceId);
  if (!piece) return null;
  const state = { config: st.match.ruleConfig, mapId: st.match.mapId, pieces: st.pieces, gates: Object.fromEntries((st.turn.gates ?? []).map((s) => [s, true])), effects: st.turn.shields.map((x) => ({ kind: 'shield', ...x })) };
  return targetFor(state as any, piece as any, { dice: st.turn.dice, natural: st.turn.natural, reverse: st.turn.reverse }, chosenDie());
}

/** Rời trận offline; nếu có hồ sơ thì nối lại để đồng bộ phòng online. */
export function leaveLocal() {
  stopLocal();
  if (get().profile) startSession();
}
