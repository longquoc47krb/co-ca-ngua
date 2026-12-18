import { MAPS } from '@ccn/engine';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { Server } from 'socket.io';
import { openapi } from './openapi.js';
import { registerAuth } from './auth.js';
import { config } from './config.js';
import { HTTP_LIMIT, limiter } from './ratelimit.js';
import { setupSockets } from './sockets.js';
import { Store } from './store.js';

export async function startServer(port = config.port) {
  const app = Fastify({ logger: !config.fast, trustProxy: config.trustProxy });
  await app.register(cookie);
  await app.register(cors, { origin: config.corsOrigin, credentials: true });
  const store = await Store.open();
  if (!config.fast) {
    app.addHook('onRequest', async (req, reply) => {
      if (req.url === '/api/health') return;
      if (limiter.limited(`http:${req.ip}`, ...HTTP_LIMIT)) {
        return reply.code(429).header('retry-after', '60').send({ ok: false, code: 'RATE_LIMITED', message: 'Quá nhiều yêu cầu, thử lại sau' });
      }
    });
  }

  if (config.docs) {
    await app.register(swagger, { mode: 'static', specification: { document: openapi as never } });
    await app.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: { docExpansion: 'list', deepLinking: true, persistAuthorization: true },
    });
  }

  let sockets: ReturnType<typeof setupSockets> | undefined;
  registerAuth(app, store, { onSessionRevoked: (sid) => sockets?.disconnectSession(sid) });
  app.get('/api/health', async () => ({ ok: true, rooms: sockets?.lobby.rooms.size ?? 0 }));
  app.get('/api/maps', async () => ({ ok: true, maps: Object.values(MAPS).map((m) => ({ id: m.id, name: m.name })) }));

  await app.ready();
  const io = new Server(app.server, { cors: { origin: config.corsOrigin, credentials: true } });
  sockets = setupSockets(io, store);
  await app.listen({ port, host: config.host });

  const close = async () => {
    sockets?.lobby.shutdown();
    io.close();
    await app.close();
    await store.close();
  };
  return { app, io, store, close, port: (app.server.address() as { port: number }).port };
}
