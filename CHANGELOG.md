# Changelog

## [Unreleased]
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
