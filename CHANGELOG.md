# Changelog

## [Unreleased]
### M4 — Vật phẩm (nội dung tạm, chờ duyệt)
- Hộp vật phẩm trên đường đua, túi 2 món, bốn vật phẩm khai báo bằng JSON, gồm bẫy ẩn.
- Server gửi riêng cho từng người: đối thủ và bot không nhận được bẫy hay túi đồ của người khác.
- Bật/tắt khi chơi offline và trong phòng online. Hộp dùng model `prop.item_box` của Codex.
- Phím I, O dùng vật phẩm.

### Hình ảnh
- Quân cờ dùng ngựa sứ của Codex (cắt tạm từ `assets/source/horse.png`, tô màu theo ghế) cho tới khi có asset `piece.horse.base`; asset READY sẽ tự thay thế.
- Bỏ icon SVG tạm, dùng `ui.app_icon` của Codex.

### M3 — Nhân vật và kỹ năng (nội dung tạm, chờ duyệt)
- Bốn nhân vật Phong, Thạch, May, Sấm với kỹ năng khai báo bằng JSON; bật/tắt khi chơi offline và trong phòng online.
- Bot dùng kỹ năng; công cụ đo cân bằng `pnpm --filter @ccn/engine balance`.
- Phím K dùng kỹ năng.

### Fixed
- Bot Vừa yếu hơn bot Dễ (lỗi từ V1); thứ tự sức mạnh giờ là Dễ < Vừa < Khó.

### M2 — PvE và Local
- Chơi offline: đấu máy và hot-seat 2–4 người, không cần hồ sơ hay server; cài PWA xong tắt mạng vẫn chơi được.
- Bot Khó (Web Worker).
- Gói mới `@ccn/match` (`MatchController`) dùng chung cho server và trình duyệt.
- Phím 1–4 chọn quân.
- Playwright E2E (`pnpm e2e`), thêm vào CI.
- Sửa lỗi: hoạt ảnh dở dang bị bỏ có thể làm hàng đợi treo (rời trận, resync); phím Space trong ô chat bị chặn; mất mạng làm nút đăng ký đứng.

### M1 — Data-driven + asset pipeline
- Gói mới: `@ccn/content` (bản đồ, luật, theme dạng JSON), `@ccn/assets` (AssetManager), `@ccn/protocol` (message).
- Client dùng asset của Codex: bàn, xúc xắc, nền, hiệu ứng đá quân, logo, icon HUD, huy hiệu, icon PWA; hỗ trợ quân sprite tô màu khi `piece.horse.base` sẵn sàng.
- Sửa lỗi có từ V1: màn trận đấu sập khi mở (selector Zustand trả mảng mới).
- Camera mặc định lùi xa để thấy trọn bàn trên màn hình ngang.
- `pnpm test` chạy test của mọi gói.

### Security
- Xúc xắc dùng ChaCha20 với seed 256-bit; trước đây seed dò ngược được từ `seedHash` gửi đầu trận.

### Changed
- Asset Contract v1.1: quân và nhân vật là sprite 2D chibi men sứ (Owner duyệt).
- `ENGINE_VERSION` = 2. Lịch sử trận lưu thêm `engineVersion`, `config`, `seats`; bản ghi cũ không phát lại được.

### Fixed
- `assets:validate` chạy được khi chưa có manifest.

### Added
- Roadmap, task list, tài liệu kiến trúc.
- Shared Asset Contract v1.0, JSON schema, 23 asset request, manifest rỗng.
- `pnpm assets:validate`.
- `replay()`, golden replay test, CI workflow.
- `CLAUDE.md` và `AGENTS.md` quy định vai trò hai agent.

## [0.1.0]
- V1: engine Chuẩn Việt/Nhanh, bot, server phòng online, client 3D PWA.
