// Kết bạn, tin nhắn và mời phòng. Mỗi cặp người chơi là một `FriendRow`; không phụ thuộc socket.
import { CHARACTERS } from '@ccn/engine';
import { FRIEND_LIMITS, type FriendEntry, type FriendMessage, type FriendRelation, type FriendStats, type FriendsState } from '@ccn/protocol';
import { randomUUID } from 'node:crypto';
import type { FriendRow, Store, UserRow } from './store.js';

export class FriendError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

export interface FriendHooks {
  online: (userId: string) => boolean;
  push: (userId: string, event: string, payload: unknown) => void;
}

export const pairId = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

export class Friends {
  constructor(private store: Store, private hooks: FriendHooks) {}

  private other(row: FriendRow, me: string) { return row.a === me ? row.b : row.a; }

  private target(me: string, pid: string): UserRow {
    const u = this.store.userByPublicId(pid.trim().toUpperCase()) ?? this.store.userByPublicId(pid.trim());
    if (!u) throw new FriendError('NOT_FOUND', 'Không tìm thấy người chơi này');
    if (u.id === me) throw new FriendError('SELF', 'Đây là chính bạn');
    return u;
  }

  /** Dòng đã là bạn bè; mọi thao tác nhắn tin, mời, xem thống kê đều đi qua đây. */
  private friendship(me: string, pid: string): { row: FriendRow; user: UserRow } {
    const user = this.target(me, pid);
    const row = this.store.friend(pairId(me, user.id));
    if (!row?.accepted) throw new FriendError('NOT_FRIENDS', 'Hai bạn chưa kết bạn');
    return { row, user };
  }

  private relation(me: string, them: string): FriendRelation {
    const row = this.store.friend(pairId(me, them));
    return !row ? 'none' : row.accepted ? 'friend' : row.by === me ? 'outgoing' : 'incoming';
  }

  private entry(me: string, u: UserRow, row?: FriendRow): FriendEntry {
    const unread = row ? row.messages.filter((m) => m.from !== me && m.at > (row.read[me] ?? 0)).length : 0;
    return { pid: u.publicId, name: u.displayName, online: !!row?.accepted && this.hooks.online(u.id), unread };
  }

  list(me: string): FriendsState {
    const out: FriendsState = { friends: [], incoming: [], outgoing: [] };
    for (const row of this.store.friendsOf(me)) {
      const u = this.store.getUser(this.other(row, me));
      if (!u) continue;
      (row.accepted ? out.friends : row.by === me ? out.outgoing : out.incoming).push(this.entry(me, u, row));
    }
    out.friends.sort((x, y) => Number(y.online) - Number(x.online) || y.unread - x.unread || x.name.localeCompare(y.name, 'vi'));
    return out;
  }

  /** Tìm theo đúng ID, hoặc theo tên (không phân biệt hoa thường và dấu). */
  search(me: string, query: string) {
    const q = query.trim();
    if (q.length < 2) return [];
    const exact = this.store.userByPublicId(q) ?? this.store.userByPublicId(q.toUpperCase());
    const byName = this.store.users().filter((u) => fold(u.displayName).includes(fold(q)));
    return [...new Set([...(exact ? [exact] : []), ...byName])]
      .filter((u) => u.id !== me)
      .slice(0, FRIEND_LIMITS.searchResults)
      .map((u) => ({ pid: u.publicId, name: u.displayName, relation: this.relation(me, u.id) }));
  }

  /** Gửi lời mời; người kia đã mời mình trước thì thành bạn luôn. */
  add(me: string, pid: string): FriendRelation {
    const u = this.target(me, pid);
    const now = this.relation(me, u.id);
    if (now === 'friend' || now === 'outgoing') return now;
    if (now === 'incoming') { this.respond(me, pid, true); return 'friend'; }
    const mine = this.store.friendsOf(me);
    if (mine.filter((r) => r.accepted).length >= FRIEND_LIMITS.friends) throw new FriendError('FULL', 'Danh sách bạn đã đầy');
    if (mine.filter((r) => !r.accepted && r.by === me).length >= FRIEND_LIMITS.pending) throw new FriendError('FULL', 'Bạn đang có quá nhiều lời mời chờ trả lời');
    this.store.saveFriend({ id: pairId(me, u.id), a: me < u.id ? me : u.id, b: me < u.id ? u.id : me, by: me, accepted: false, createdAt: Date.now(), read: {}, messages: [] });
    this.changed(me, u.id);
    return 'outgoing';
  }

  respond(me: string, pid: string, accept: boolean) {
    const u = this.target(me, pid);
    const row = this.store.friend(pairId(me, u.id));
    if (!row || row.accepted || row.by === me) throw new FriendError('NOT_FOUND', 'Không còn lời mời này');
    if (accept) { row.accepted = true; this.store.saveFriend(row); }
    else this.store.deleteFriend(row.id);
    this.changed(me, u.id);
  }

  /** Hủy kết bạn hoặc rút lời mời; tin nhắn của cặp bị xóa theo. */
  remove(me: string, pid: string) {
    const u = this.target(me, pid);
    this.store.deleteFriend(pairId(me, u.id));
    this.changed(me, u.id);
  }

  private changed(...users: string[]) { for (const id of users) this.hooks.push(id, 'friends:changed', {}); }

  private view(me: string, m: FriendRow['messages'][number]): FriendMessage {
    return { id: m.id, mine: m.from === me, at: m.at, text: m.text, emoteId: m.emoteId, inviteCode: m.inviteCode };
  }

  private post(me: string, pid: string, body: { text?: string; emoteId?: number; inviteCode?: string }): FriendMessage {
    const { row, user } = this.friendship(me, pid);
    // thời điểm tăng dần trong cặp để đếm tin chưa đọc không sót tin cùng mili giây
    const at = Math.max(Date.now(), (row.messages.at(-1)?.at ?? 0) + 1);
    const message = { id: randomUUID(), from: me, at, ...body };
    row.messages = [...row.messages, message].slice(-FRIEND_LIMITS.messages);
    row.read[me] = at;
    this.store.saveFriend(row);
    const self = this.store.getUser(me)!;
    this.hooks.push(user.id, 'friends:message', { pid: self.publicId, name: self.displayName, message: this.view(user.id, message) });
    this.hooks.push(me, 'friends:message', { pid: user.publicId, name: user.displayName, message: this.view(me, message) });
    return this.view(me, message);
  }

  send(me: string, pid: string, text: string | undefined, emoteId: number | undefined) {
    const clean = text?.trim().slice(0, FRIEND_LIMITS.textLength);
    if (!clean && emoteId === undefined) throw new FriendError('EMPTY', 'Tin nhắn trống');
    return this.post(me, pid, clean ? { text: clean } : { emoteId });
  }

  /** Mời vào phòng: lưu như một tin nhắn nên người đang vắng vẫn thấy khi quay lại. */
  invite(me: string, pid: string, inviteCode: string) { return this.post(me, pid, { inviteCode }); }

  messages(me: string, pid: string): FriendMessage[] {
    const { row } = this.friendship(me, pid);
    this.markRead(me, row);
    return row.messages.map((m) => this.view(me, m));
  }

  read(me: string, pid: string) { this.markRead(me, this.friendship(me, pid).row); }

  private markRead(me: string, row: FriendRow) {
    const last = row.messages.at(-1)?.at ?? 0;
    if ((row.read[me] ?? 0) >= last) return;
    row.read[me] = last;
    this.store.saveFriend(row);
  }

  /** Chỉ bạn bè xem được; lịch sử từng trận vẫn chỉ chủ tài khoản xem. */
  stats(me: string, pid: string): FriendStats {
    const { user } = this.friendship(me, pid);
    const count = new Map<string, number>();
    for (const h of this.store.historyOf(user.id, 200)) {
      const seat = h.players.find((p) => p.userId === user.id)?.seat;
      const c = seat === undefined ? undefined : h.characters?.[seat];
      if (c && CHARACTERS[c]) count.set(c, (count.get(c) ?? 0) + 1);
    }
    const favorite = [...count].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    return { pid: user.publicId, name: user.displayName, ...user.stats, favorite };
  }
}
