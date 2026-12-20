# Cờ Cá Ngựa Online (V1)

Monorepo TypeScript theo GDD "Cờ Cá Ngựa Online thế hệ mới".

- `packages/engine`: luật chơi thuần TS (Cổ điển, Tốc chiến), bot Easy/Medium, RNG có seed
- `apps/server`: Fastify + Socket.IO (phòng, mã mời, reconnect, timeout, bot thay thế, tài khoản khách + mã khôi phục)
- `apps/web`: React + three.js (bàn cờ 3D), PWA

## Chạy
```
pnpm install
pnpm dev          # chạy cả server + web
pnpm dev:server   # http://localhost:3001
pnpm dev:web      # http://localhost:5173 (proxy sang server)
pnpm test         # engine + typecheck
```
Mô phỏng bot: `pnpm --filter @ccn/engine exec tsx test/simulate.ts 2000 chuan-viet`
Smoke test server: `pnpm --filter @ccn/server exec tsx test/smoke.ts`

## Khác biệt so với GDD
- Lưu trữ: Postgres/Supabase nếu có `DATABASE_URL`, nếu không thì file JSON (`apps/server/data/db.json`). Chọn bằng `CCN_STORE=json|db` trong `apps/server/.env`, hoặc `pnpm dev:json` / `pnpm dev:db`; chưa có Redis. Xem `docs/ARCHITECTURE.md` mục 8.
- Chưa có các tính năng V2 trở đi.
