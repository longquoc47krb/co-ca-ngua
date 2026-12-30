import { clientMessages, type ClientEvent } from '@ccn/protocol';
import type { Server, Socket } from 'socket.io';
import type { z } from 'zod';
import { verifyAccessToken } from './auth.js';
import { config } from './config.js';
import { Lobby, LobbyError, type Player } from './lobby.js';
import { FriendError, Friends } from './friends.js';
import { limiter, SOCKET_CONNECT_LIMIT, SOCKET_DEFAULT, SOCKET_LIMITS } from './ratelimit.js';
import type { Store } from './store.js';

const BAD_WORDS = ['đm', 'dm', 'đéo', 'địt', 'lồn', 'cặc', 'fuck', 'shit'];
const cleanText = (t: string) =>
  BAD_WORDS.reduce((acc, w) => acc.replace(new RegExp(w, 'gi'), '*'.repeat(w.length)), t);

type Ack = (r: unknown) => void;

function clientIp(socket: Socket): string {
  if (config.trustProxy) {
    const xff = socket.handshake.headers['x-forwarded-for'];
    const first = (Array.isArray(xff) ? xff[0] : xff)?.split(',')[0]?.trim();
    if (first) return first;
  }
  return socket.handshake.address;
}

export function setupSockets(io: Server, store: Store) {
  const userSockets = new Map<string, Set<string>>();
  const lastChat = new Map<string, number>();
  const lastEmote = new Map<string, number>();

  const forEachSocket = (userId: string, fn: (s: Socket) => void) => {
    for (const id of userSockets.get(userId) ?? []) {
      const s = io.sockets.sockets.get(id);
      if (s) fn(s);
    }
  };

  const lobby = new Lobby(
    {
      toRoom: (roomId, event, payload) => io.to(`room:${roomId}`).emit(event, payload),
      toUser: (userId, event, payload) => forEachSocket(userId, (s) => s.emit(event, payload)),
      joinSocketRoom: (userId, roomId) => forEachSocket(userId, (s) => void s.join(`room:${roomId}`)),
      leaveSocketRoom: (userId, roomId) => forEachSocket(userId, (s) => void s.leave(`room:${roomId}`)),
    },
    store,
  );

  const friends = new Friends(store, {
    online: (userId) => userSockets.has(userId),
    push: (userId, event, payload) => forEachSocket(userId, (s) => s.emit(event, payload)),
  });
  /** bạn bè thấy ngay mình vừa vào hay rời mạng */
  const presence = (userId: string) => {
    for (const f of store.friendsOf(userId)) if (f.accepted) forEachSocket(f.a === userId ? f.b : f.a, (s) => s.emit('friends:changed', {}));
  };

  const restored = lobby.restoreLive();
  if (restored.restored || restored.dropped) console.log(`[lobby] khôi phục ${restored.restored} trận, bỏ ${restored.dropped} trận không dùng được`);

  io.use((socket, next) => {
    if (!config.fast && limiter.limited(`conn:${clientIp(socket)}`, ...SOCKET_CONNECT_LIMIT)) return next(new Error('RATE_LIMITED'));
    const claims = verifyAccessToken(socket.handshake.auth?.token as string | undefined);
    const session = claims && store.getSession(claims.sid);
    const user = claims && store.getUser(claims.uid);
    if (!claims || !session || session.revoked || !user) return next(new Error('UNAUTHORIZED'));
    socket.data.userId = user.id;
    socket.data.sid = session.id;
    next();
  });

  const playerOf = (userId: string): Player => {
    const u = store.getUser(userId)!;
    return { userId, pid: u.publicId, name: u.displayName };
  };

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    const set = userSockets.get(userId) ?? new Set();
    const first = set.size === 0;
    set.add(socket.id);
    userSockets.set(userId, set);

    const room = lobby.attach(userId);
    if (room?.match && !room.match.ended) {
      const me = room.match.seatOfUser(userId)?.seat ?? 'spectator';
      socket.emit('match:started', { ...room.match.meta(), view: room.match.snapshot(me).view });
      socket.emit('match:snapshot', room.match.snapshot(me));
      socket.emit('game:turn', room.match.turnInfo(me));
    } else if (!room) {
      socket.emit('room:none', {});
    }
    if (first) presence(userId);

    const on = <E extends ClientEvent>(event: E, fn: (data: z.infer<(typeof clientMessages)[E]>, ack: Ack) => void | Promise<void>) => {
      const schema = clientMessages[event];
      socket.on(event as string, async (raw: unknown, ack?: Ack) => {
        const reply: Ack = typeof ack === 'function' ? ack : () => {};
        const [max, windowMs] = SOCKET_LIMITS[event as string] ?? SOCKET_DEFAULT;
        if (!config.fast && limiter.limited(`ev:${userId}:${event as string}`, max, windowMs)) {
          return reply({ ok: false, code: 'RATE_LIMITED', message: 'Thao tác quá nhanh' });
        }
        const parsed = schema.safeParse(raw ?? {});
        if (!parsed.success) return reply({ ok: false, code: 'BAD_REQUEST', message: 'Dữ liệu không hợp lệ' });
        try { await fn(parsed.data as z.infer<(typeof clientMessages)[E]>, reply); }
        catch (e) {
          if (e instanceof LobbyError || e instanceof FriendError) reply({ ok: false, code: e.code, message: e.message });
          else { console.error(`[socket ${event}]`, e); reply({ ok: false, code: 'INTERNAL', message: 'Lỗi máy chủ' }); }
        }
      });
    };

    on('room:create', (d, ack) => {
      const r = lobby.create(playerOf(userId), d);
      ack({ ok: true, roomId: r.id, inviteCode: r.inviteCode });
    });
    on('room:join', (d, ack) => {
      const r = lobby.join(playerOf(userId), d);
      ack({ ok: true, roomId: r.id, inviteCode: r.inviteCode });
    });
    // người rời không còn trong kênh phòng nên phải báo riêng, không thì màn hình đứng lại ở phòng / bàn cờ
    on('room:leave', (_d, ack) => { lobby.leave(userId); forEachSocket(userId, (s) => void s.emit('room:none')); ack({ ok: true }); });
    on('room:list', (d, ack) =>
      ack({ ok: true, ...lobby.list(d.mode, d.page ?? 0) }));
    on('room:settings', (d, ack) => { lobby.settings(userId, d); ack({ ok: true }); });
    on('room:addBot', (d, ack) => {
      lobby.addBot(userId, d.difficulty ?? 'easy', d.seat); ack({ ok: true });
    });
    on('room:kick', (d, ack) => { lobby.kick(userId, d.seat); ack({ ok: true }); });
    on('room:character', (d, ack) => { lobby.setCharacter(userId, d.characterId); ack({ ok: true }); });
    on('room:teamName', (d, ack) => { lobby.setTeamName(userId, d.team, d.name); ack({ ok: true }); });
    on('room:captain', (d, ack) => { lobby.setCaptain(userId, d.team, d.pid); ack({ ok: true }); });
    on('room:teamEmblem', (d, ack) => { lobby.setTeamEmblem(userId, d.team, d.emblem); ack({ ok: true }); });
    on('room:color', (d, ack) => { lobby.setColor(userId, d.color, d.seat); ack({ ok: true }); });
    on('room:outfit', (d, ack) => { lobby.setOutfit(userId, d.outfitId, d.seat); ack({ ok: true }); });
    on('room:ready', (d, ack) => { lobby.ready(userId, d.ready); ack({ ok: true }); });
    on('room:swap', (d, ack) => { lobby.swapSeats(userId, d.a, d.b); ack({ ok: true }); });
    on('room:shuffle', (_d, ack) => { lobby.shuffleSeats(userId); ack({ ok: true }); });
    on('room:fillBots', (d, ack) => { lobby.fillBots(userId, d?.difficulty); ack({ ok: true }); });
    on('room:seat', (d, ack) => { lobby.moveSeat(userId, d.seat); ack({ ok: true }); });
    on('room:start', (_d, ack) => { lobby.requestStart(userId); ack({ ok: true }); });
    on('room:rematch', (_d, ack) => { lobby.rematch(userId); ack({ ok: true }); });

    on('game:action', (d, ack) => {
      const room = lobby.roomOf(userId);
      if (!room?.match || room.match.id !== d.matchId) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Không có trận này' });
      ack(room.match.humanAction(userId, d.seq, d.expectedVersion, d.action));
    });
    on('match:resync', (d, ack) => {
      const room = lobby.roomOf(userId);
      if (!room?.match || room.match.id !== d.matchId) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Không có trận này' });
      const me = room.match.seatOfUser(userId)?.seat ?? 'spectator';
      ack({ ok: true, ...room.match.snapshot(me), meta: room.match.meta() });
      socket.emit('game:turn', room.match.turnInfo(me));
    });

    on('chat:send', (d, ack) => {
      const room = lobby.roomOf(userId);
      if (!room) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Bạn chưa ở trong phòng' });
      const now = Date.now();
      if (now - (lastChat.get(userId) ?? 0) < (config.fast ? 1 : 1000)) return ack({ ok: false, code: 'RATE_LIMITED', message: 'Gõ chậm thôi' });
      lastChat.set(userId, now);
      const slot = room.slots.find((s) => s?.userId === userId);
      lobby['hooks'].toRoom(room.id, 'chat:message', { seat: slot?.seat ?? null, pid: slot?.pid, name: slot?.name ?? 'Khán giả', text: cleanText(d.text.trim()), at: now });
      ack({ ok: true });
    });
    on('ping:send', (d, ack) => { lobby.ping(userId, d.kind, d.piece); ack({ ok: true }); });
    on('emote:send', (d, ack) => {
      const room = lobby.roomOf(userId);
      const slot = room?.slots.find((s) => s?.userId === userId);
      if (!room || !slot) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Bạn chưa ở trong phòng' });
      const now = Date.now();
      if (now - (lastEmote.get(userId) ?? 0) < (config.fast ? 1 : 3000)) return ack({ ok: false, code: 'RATE_LIMITED', message: 'Mỗi 3 giây một biểu cảm' });
      lastEmote.set(userId, now);
      lobby['hooks'].toRoom(room.id, 'emote:show', { seat: slot.seat, emoteId: d.emoteId });
      ack({ ok: true });
    });

    on('friends:list', (_d, ack) => ack({ ok: true, ...friends.list(userId) }));
    on('friends:search', (d, ack) => ack({ ok: true, results: friends.search(userId, d.q) }));
    on('friends:add', (d, ack) => ack({ ok: true, relation: friends.add(userId, d.pid) }));
    on('friends:respond', (d, ack) => { friends.respond(userId, d.pid, d.accept); ack({ ok: true }); });
    on('friends:remove', (d, ack) => { friends.remove(userId, d.pid); ack({ ok: true }); });
    on('friends:messages', (d, ack) => ack({ ok: true, messages: friends.messages(userId, d.pid) }));
    on('friends:send', (d, ack) => ack({ ok: true, message: friends.send(userId, d.pid, d.text && cleanText(d.text), d.emoteId) }));
    on('friends:read', (d, ack) => { friends.read(userId, d.pid); ack({ ok: true }); });
    on('friends:invite', (d, ack) => {
      const room = lobby.roomOf(userId);
      if (!room) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Tạo hoặc vào phòng trước rồi mới mời được' });
      ack({ ok: true, message: friends.invite(userId, d.pid, room.inviteCode) });
    });
    on('friends:stats', (d, ack) => ack({ ok: true, stats: friends.stats(userId, d.pid) }));

    socket.on('disconnect', () => {
      const s = userSockets.get(userId);
      s?.delete(socket.id);
      if (!s || s.size === 0) { userSockets.delete(userId); lobby.detach(userId); presence(userId); }
    });
  });

  return {
    lobby,
    disconnectSession(sessionId: string) {
      for (const s of io.sockets.sockets.values()) if (s.data.sid === sessionId) s.disconnect(true);
    },
  };
}
