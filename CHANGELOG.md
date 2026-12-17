# Changelog

## [Unreleased]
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
