// Bạn bè phía máy khách: danh sách, tin nhắn, lời mời vào phòng và link mời.
import type { FriendMessage, FriendsState } from '@ccn/protocol';
import type { Socket } from 'socket.io-client';
import { create } from 'zustand';
import { stopLocal } from './local';
import { emit } from './net';
import { gateMatch } from './preload';
import { sfx } from './sound';
import { useGame } from './store';

export interface FriendsUi {
  list: FriendsState;
  open: boolean;
  /** đang mở khung chat với ai */
  chat: { pid: string; name: string } | null;
  messages: FriendMessage[];
  /** lời mời vừa đến, hiện thành băng thông báo */
  invite: { pid: string; name: string; code: string } | null;
}

const EMPTY: FriendsState = { friends: [], incoming: [], outgoing: [] };
export const useFriends = create<FriendsUi>(() => ({ list: EMPTY, open: false, chat: null, messages: [], invite: null }));

/** Số hiện trên nút Bạn bè: tin chưa đọc cộng lời mời kết bạn. */
export const friendBadge = (s: FriendsUi) => s.list.friends.reduce((n, f) => n + f.unread, 0) + s.list.incoming.length;

export async function loadFriends() {
  const r = await emit('friends:list');
  if (r.ok) useFriends.setState({ list: { friends: r.friends, incoming: r.incoming, outgoing: r.outgoing } });
}

export async function openChat(pid: string, name: string) {
  useFriends.setState({ open: true, chat: { pid, name }, messages: [] });
  const r = await emit('friends:messages', { pid });
  if (useFriends.getState().chat?.pid !== pid) return;
  if (r.ok) { useFriends.setState({ messages: r.messages }); void loadFriends(); }
  else useGame.getState().say(r.message);
}

export const closeFriends = () => useFriends.setState({ open: false, chat: null, messages: [] });

/** Gọi một thao tác bạn bè; lỗi thì hiện thông báo. */
export async function friendAction(event: string, data: object): Promise<any> {
  const r = await emit(event, data);
  if (!r.ok) useGame.getState().say(r.message);
  else void loadFriends();
  return r;
}

export function bindFriends(socket: Socket) {
  socket.on('connect', () => void loadFriends());
  socket.on('friends:changed', () => void loadFriends());
  socket.on('friends:message', ({ pid, name, message }: { pid: string; name: string; message: FriendMessage }) => {
    const { chat, open } = useFriends.getState();
    const looking = open && chat?.pid === pid;
    if (looking) useFriends.setState((s) => (s.messages.some((m) => m.id === message.id) ? s : { messages: [...s.messages, message] }));
    if (!message.mine) {
      if (looking) void emit('friends:read', { pid }).then(loadFriends);
      else if (message.inviteCode) { sfx.toast(); useFriends.setState({ invite: { pid, name, code: message.inviteCode } }); }
      else useGame.getState().say(`${name}: ${message.text ?? 'gửi một biểu cảm'}`);
    }
    if (!looking) void loadFriends();
  });
}

export async function joinByCode(code: string) {
  useFriends.setState({ invite: null, open: false, chat: null });
  const game = useGame.getState();
  if (game.room?.inviteCode === code) return;
  if (game.localSeats) stopLocal(); // trận trên máy đã được lưu, chơi tiếp sau
  if (game.room) { await emit('room:leave'); }
  await gateMatch();
  const r = await emit('room:join', { inviteCode: code });
  if (!r.ok) useGame.getState().say(r.message);
}

export const inviteLink = (code: string) => `${location.origin}/?room=${code}`;

const PENDING = 'ccn.invite';
/** Mở từ link mời: nhớ mã để vào phòng khi đã có hồ sơ và kết nối. */
export function rememberInviteLink() {
  const url = new URL(location.href);
  const code = url.searchParams.get('room');
  if (!code) return;
  try { sessionStorage.setItem(PENDING, code.slice(0, 10).toUpperCase()); } catch { /* chế độ riêng tư */ }
  url.searchParams.delete('room');
  history.replaceState(null, '', url);
}

export function joinPendingInvite() {
  let code: string | null = null;
  try { code = sessionStorage.getItem(PENDING); sessionStorage.removeItem(PENDING); } catch { /* chế độ riêng tư */ }
  if (code) void joinByCode(code);
}
