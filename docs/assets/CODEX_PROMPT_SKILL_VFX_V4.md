# Prompt cho Codex — hiệu ứng cho bộ kỹ năng V4

Làm 4 spritesheet đã đăng ký trong `ASSET_REQUESTS.json`: `vfx.fx_quake`, `vfx.fx_frost_domain`, `vfx.fx_water_dragon`, `vfx.root_tile`.

- Chất lượng và cách dựng lớp theo `CODEX_PROMPT_VFX_V2.md` (kiểu game MOBA, vẽ raster nhiều lớp). Vẽ nguyên bản, không chép tài sản của hãng khác.
- Kích thước, số khung, fps, anchor và ngân sách theo `ASSET_REQUESTS.json`.
- Nguồn vào `assets/source/A24/`; cập nhật `ASSET_MANIFEST.json`, chạy `pnpm assets:validate`.
- Làm mẫu `vfx.fx_water_dragon` trước, chờ chủ dự án duyệt rồi làm phần còn lại.
