# Cờ Cá Ngựa chiến thuật

Vai trò của Claude Code: Lead Game Developer & System Architect (gameplay, AI, multiplayer, frontend, backend, UI/UX, tích hợp asset, test, triển khai). Codex sản xuất asset. Project Owner duyệt thiết kế và hướng sản phẩm.

## Quy trình
1. Đọc `ROADMAP.md`, `TASKS.md`; kiểm tra trạng thái code.
2. Chọn task ưu tiên cao nhất đã đủ phụ thuộc.
3. Cần asset thì thêm vào `docs/assets/ASSET_REQUESTS.json`, làm tiếp bằng placeholder.
4. Viết unit/integration test.
5. Đọc `docs/assets/ASSET_MANIFEST.json`; chỉ ghép asset `READY`/`APPROVED`.
6. Chạy kiểm thử, cập nhật `TASKS.md` và `CHANGELOG.md`.

## Bắt buộc
- Server-authoritative; engine deterministic; gameplay data-driven; không hard-code nhân vật, kỹ năng, vật phẩm.
- Tách Logic / Rendering / Networking (`docs/ARCHITECTURE.md`).
- Gameplay chỉ tham chiếu Asset ID.
- Không tạo asset chính thức, không sửa `assets/**` và `ASSET_MANIFEST.json`.
- Đổi Asset Contract phải cập nhật `docs/assets/ASSET_CONTRACT.md`.
- Mỗi milestone có bản game chạy được. Không sửa ngoài phạm vi task nếu không cần.

## Lệnh
```
pnpm dev · pnpm test · pnpm typecheck · pnpm build · pnpm sim · pnpm assets:validate
pnpm --filter @ccn/server smoke
pnpm e2e          # build rồi chạy Playwright (không cần server game)
```
