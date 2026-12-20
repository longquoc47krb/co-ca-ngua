import { describe, expect, it } from 'vitest';
import { Friends } from '../src/friends.js';
import { MemoryPersistence } from '../src/persistence.js';
import { Store, type UserRow } from '../src/store.js';

process.env.CCN_PERSIST = '0';

const user = (id: string, name: string): UserRow => ({ id, publicId: `CCN-${id.toUpperCase()}`, displayName: name, recoveryKey: id, recoveryLast4: '0000', recoveryConfirmed: true, pwFails: 0, pwLockUntil: 0, createdAt: 0, stats: { games: 4, wins: 1, captures: 7 } });

async function setup() {
  const store = await Store.open(new MemoryPersistence());
  for (const u of [user('a', 'An Đào'), user('b', 'Bình'), user('c', 'Cúc')]) store.addUser(u);
  const pushed: [string, string][] = [];
  const friends = new Friends(store, { online: (id) => id === 'b', push: (id, event) => pushed.push([id, event]) });
  return { store, friends, pushed };
}

describe('bạn bè', () => {
  it('tìm theo ID hoặc tên không dấu, không thấy chính mình', async () => {
    const { friends } = await setup();
    expect(friends.search('b', 'an dao').map((r) => r.pid)).toEqual(['CCN-A']);
    expect(friends.search('b', 'ccn-c').map((r) => r.name)).toEqual(['Cúc']);
    expect(friends.search('a', 'an dao')).toEqual([]);
  });
  it('gửi lời mời, chấp nhận; chưa là bạn thì không nhắn và không xem thống kê', async () => {
    const { friends } = await setup();
    expect(friends.add('a', 'CCN-B')).toBe('outgoing');
    expect(friends.list('b').incoming.map((f) => f.pid)).toEqual(['CCN-A']);
    expect(() => friends.send('a', 'CCN-B', 'chào', undefined)).toThrow();
    expect(() => friends.stats('a', 'CCN-B')).toThrow();
    expect(() => friends.respond('a', 'CCN-B', true)).toThrow(); // người gửi không tự chấp nhận
    friends.respond('b', 'CCN-A', true);
    expect(friends.list('a').friends).toMatchObject([{ pid: 'CCN-B', online: true }]);
    expect(friends.stats('a', 'CCN-B')).toMatchObject({ games: 4, wins: 1, captures: 7, favorite: null });
  });
  it('hai bên cùng mời thì thành bạn', async () => {
    const { friends } = await setup();
    friends.add('a', 'CCN-B');
    expect(friends.add('b', 'CCN-A')).toBe('friend');
  });
  it('tin nhắn: đếm chưa đọc, giữ tối đa 100, cắt 200 ký tự, mời phòng', async () => {
    const { friends } = await setup();
    friends.add('a', 'CCN-B'); friends.add('b', 'CCN-A');
    for (let i = 0; i < 105; i++) friends.send('a', 'CCN-B', `tin ${i}`, undefined);
    friends.invite('a', 'CCN-B', 'ABC123');
    expect(friends.list('b').friends[0].unread).toBe(100);
    const all = friends.messages('b', 'CCN-A');
    expect(all).toHaveLength(100);
    expect(all.at(-1)).toMatchObject({ inviteCode: 'ABC123', mine: false });
    expect(friends.list('b').friends[0].unread).toBe(0);
    expect(friends.send('b', 'CCN-A', 'x'.repeat(300), undefined).text).toHaveLength(200);
    expect(() => friends.send('b', 'CCN-A', '   ', undefined)).toThrow();
  });
  it('hủy kết bạn xóa cả hai phía', async () => {
    const { friends } = await setup();
    friends.add('a', 'CCN-B'); friends.add('b', 'CCN-A');
    friends.remove('a', 'CCN-B');
    expect(friends.list('b')).toEqual({ friends: [], incoming: [], outgoing: [] });
  });
});
