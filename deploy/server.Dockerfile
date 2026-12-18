# Máy chủ game (Fastify + Socket.IO). Web tĩnh nằm ở Vercel, không build ở đây.
FROM node:22-slim
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY apps/server ./apps/server
COPY apps/web/package.json ./apps/web/package.json
RUN pnpm install --frozen-lockfile --filter @ccn/server...
ENV NODE_ENV=production CCN_TRUST_PROXY=1
EXPOSE 3001
CMD ["pnpm", "--filter", "@ccn/server", "start"]
