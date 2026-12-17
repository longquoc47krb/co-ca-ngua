import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import { verifyAccessToken } from './auth.js';
import { config } from './config.js';
import { Lobby, LobbyError, type Player } from './lobby.js';
import type { Store } from './store.js';

const BAD_WORDS = ['đm', 'dm', 'đéo', 'địt', 'lồn', 'cặc', 'fuck', 'shit'];
const cleanText = (t: string) =>
  BAD_WORDS.reduce((acc, w) => acc.replace(new RegExp(w, 'gi'), '*'.repeat(w.length)), t);

const seatSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const actionSchema = z.union([z.object({ type: z.literal('roll') }), z.object({ type: z.literal('move'), pieceId: z.number().int().min(0).max(15) })]);

type Ack = (r: unknown) => void;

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

  io.use((socket, next) => {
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
      socket.emit('match:started', { ...room.match.meta(), view: room.match.snapshot().view });
      socket.emit('match:snapshot', room.match.snapshot());
      const t = room.match.state.turn;
      socket.emit('game:turn', { matchId: room.match.id, seat: t.seat, phase: t.phase, dice: t.dice, legal: t.legal, round: room.match.state.round, deadline: room.match.deadline });
    } else if (!room) {
      socket.emit('room:none', {});
    }
    void first;

    const on = <S extends z.ZodTypeAny>(event: string, schema: S, fn: (data: z.infer<S>, ack: Ack) => void | Promise<void>) => {
      socket.on(event, async (raw: unknown, ack?: Ack) => {
        const reply: Ack = typeof ack === 'function' ? ack : () => {};
        const parsed = schema.safeParse(raw ?? {});
        if (!parsed.success) return reply({ ok: false, code: 'BAD_REQUEST', message: 'Dữ liệu không hợp lệ' });
        try { await fn(parsed.data, reply); }
        catch (e) {
          if (e instanceof LobbyError) reply({ ok: false, code: e.code, message: e.message });
          else { console.error(`[socket ${event}]`, e); reply({ ok: false, code: 'INTERNAL', message: 'Lỗi máy chủ' }); }
        }
      });
    };

    on('room:create', z.object({
      name: z.string().max(30).optional(),
      rulePreset: z.enum(['chuan-viet', 'nhanh']).optional(),
      isPrivate: z.boolean().optional(),
      maxPlayers: z.number().int().min(2).max(4).optional(),
      stopOnFirstWinner: z.boolean().optional(),
    }), (d, ack) => {
      const r = lobby.create(playerOf(userId), d);
      ack({ ok: true, roomId: r.id, inviteCode: r.inviteCode });
    });
    on('room:join', z.object({ inviteCode: z.string().max(10).optional(), roomId: z.string().max(64).optional() }), (d, ack) => {
      const r = lobby.join(playerOf(userId), d);
      ack({ ok: true, roomId: r.id, inviteCode: r.inviteCode });
    });
    on('room:leave', z.object({}), (_d, ack) => { lobby.leave(userId); ack({ ok: true }); });
    on('room:list', z.object({ mode: z.string().optional(), page: z.number().int().min(0).optional() }), (d, ack) =>
      ack({ ok: true, ...lobby.list(d.mode, d.page ?? 0) }));
    on('room:settings', z.object({
      rulePreset: z.enum(['chuan-viet', 'nhanh']).optional(), isPrivate: z.boolean().optional(),
      maxPlayers: z.number().int().min(2).max(4).optional(), stopOnFirstWinner: z.boolean().optional(),
    }), (d, ack) => { lobby.settings(userId, d); ack({ ok: true }); });
    on('room:addBot', z.object({ difficulty: z.enum(['easy', 'medium']).optional(), seat: seatSchema.optional() }), (d, ack) => {
      lobby.addBot(userId, d.difficulty ?? 'easy', d.seat); ack({ ok: true });
    });
    on('room:kick', z.object({ seat: seatSchema }), (d, ack) => { lobby.kick(userId, d.seat); ack({ ok: true }); });
    on('room:ready', z.object({ ready: z.boolean() }), (d, ack) => { lobby.ready(userId, d.ready); ack({ ok: true }); });
    on('room:start', z.object({}), (_d, ack) => { lobby.requestStart(userId); ack({ ok: true }); });
    on('room:rematch', z.object({}), (_d, ack) => { lobby.rematch(userId); ack({ ok: true }); });

    on('game:action', z.object({
      matchId: z.string(), seq: z.number().int().min(1), expectedVersion: z.number().int().optional(), action: actionSchema,
    }), (d, ack) => {
      const room = lobby.roomOf(userId);
      if (!room?.match || room.match.id !== d.matchId) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Không có trận này' });
      ack(room.match.humanAction(userId, d.seq, d.expectedVersion, d.action));
    });
    on('match:resync', z.object({ matchId: z.string(), lastEventSeq: z.number().int().optional() }), (d, ack) => {
      const room = lobby.roomOf(userId);
      if (!room?.match || room.match.id !== d.matchId) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Không có trận này' });
      ack({ ok: true, ...room.match.snapshot(), meta: room.match.meta() });
      const t = room.match.state.turn;
      socket.emit('game:turn', { matchId: room.match.id, seat: t.seat, phase: t.phase, dice: t.dice, legal: t.legal, round: room.match.state.round, deadline: room.match.deadline });
    });

    on('chat:send', z.object({ text: z.string().min(1).max(120) }), (d, ack) => {
      const room = lobby.roomOf(userId);
      if (!room) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Bạn chưa ở trong phòng' });
      const now = Date.now();
      if (now - (lastChat.get(userId) ?? 0) < (config.fast ? 1 : 1000)) return ack({ ok: false, code: 'RATE_LIMITED', message: 'Gõ chậm thôi' });
      lastChat.set(userId, now);
      const slot = room.slots.find((s) => s?.userId === userId);
      lobby['hooks'].toRoom(room.id, 'chat:message', { seat: slot?.seat ?? null, pid: slot?.pid, name: slot?.name ?? 'Khán giả', text: cleanText(d.text.trim()), at: now });
      ack({ ok: true });
    });
    on('emote:send', z.object({ emoteId: z.number().int().min(0).max(15) }), (d, ack) => {
      const room = lobby.roomOf(userId);
      const slot = room?.slots.find((s) => s?.userId === userId);
      if (!room || !slot) return ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'Bạn chưa ở trong phòng' });
      const now = Date.now();
      if (now - (lastEmote.get(userId) ?? 0) < (config.fast ? 1 : 3000)) return ack({ ok: false, code: 'RATE_LIMITED', message: 'Mỗi 3 giây một biểu cảm' });
      lastEmote.set(userId, now);
      lobby['hooks'].toRoom(room.id, 'emote:show', { seat: slot.seat, emoteId: d.emoteId });
      ack({ ok: true });
    });

    socket.on('disconnect', () => {
      const s = userSockets.get(userId);
      s?.delete(socket.id);
      if (!s || s.size === 0) { userSockets.delete(userId); lobby.detach(userId); }
    });
  });

  return {
    lobby,
    disconnectSession(sessionId: string) {
      for (const s of io.sockets.sockets.values()) if (s.data.sid === sessionId) s.disconnect(true);
    },
  };
}
