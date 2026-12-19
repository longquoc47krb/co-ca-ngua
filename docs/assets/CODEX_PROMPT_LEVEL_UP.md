# Prompt cho Codex — hiệu ứng lên cấp (A26)

Cơ chế mới: mỗi ghế lên cấp khi tổng số quân đá trong trận đạt mốc **2 / 4 / 7 / 10** (cấp 1–4). Mỗi cấp nâng trần năng lượng +25 (100 → 200) và hồi đúng phần trần mới. Khi lên cấp, game chiếu hiệu ứng trên các quân của ghế đó và chữ "LÊN CẤP N" giữa màn hình (chữ do code vẽ, asset **không** chứa chữ/số).

Đọc `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` (3 mục dưới đây), `docs/assets/CODEX_PROMPT_COMBO_FX.md` (cùng phong cách). Sản xuất vào `assets/runtime/`, cập nhật `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`. Nguồn đặt ở `assets/source/A26/`.

## 1. `vfx.level_up_burst` — spritesheet 2048×1024 (lưới 8×4, ô 256, ≤ 600 KB)
- 4 hàng = cấp 1, 2, 3, 4, cùng tâm, cùng bố cục, càng lên càng rực rỡ: hàng 1 cột sáng vàng và vòng sóng; hàng 2 thêm tia tỏa; hàng 3 thêm tàn lấp lánh nhiều lớp; hàng 4 thêm cánh sáng và vầng hào quang lớn.
- 8 khung mỗi hàng, 12 fps, không lặp; khung cuối gần trong suốt; neo [0.5, 0.75] (chân quân).
- Vàng–cam ấm, đọc rõ trên cả ô kem và ô đậm; không trắng thuần, không nhấp nháy mạnh.

## 2. `ui.level_badge_atlas` — 1024×256 (lưới 4×1, ô 256, ≤ 150 KB)
- Frame `level_1..level_4`: huy hiệu tròn/khiên đồng → bạc → vàng → vàng có cánh. **Không chữ/số**; phần giữa trống ≥ 50% để code đè số cấp.
- Đọc được ở 32 px, nền trong suốt, màu đầy đủ, viền đồng vàng cùng bộ HUD hiện có.

## 3. `audio.sfx_ui` v3 — thêm `level_up` (ogg + mp3, 1,0–1,4 s)
- Fanfare tăng dần kiểu arcade 16-bit nhưng chất liệu chuông đồng, sáo trúc, trống nhỏ; vui, ấm. Không giọng nói, nguồn gốc/CC0, ghi nguồn trong `assets/source/A24/SOURCES.md`.
- Giữ nguyên các âm cũ trong `audio.sfx_ui` (v3 là bản có thêm `level_up`).

Khi xong báo lại để Claude thay phần vẽ tạm bằng CSS trong `apps/web/src/styles.css` (`.levelup`) bằng spritesheet, đặt huy hiệu cạnh thanh năng lượng và gọi clip `level_up`.
