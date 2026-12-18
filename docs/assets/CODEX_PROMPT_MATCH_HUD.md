# Prompt cho Codex — HUD trong trận theo ảnh mẫu (A16)

Ảnh mẫu: `docs/design/ui/match_hud_reference.png`. Đọc `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` (ba request `REQUESTED` bên dưới), `assets/source/ui_kit/README.md` (bộ nút/khung đã có) rồi làm vào `assets/runtime/ui/`, cập nhật `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`.

## Việc của Codex: chỉ tài nguyên đồ họa
Claude viết toàn bộ code giao diện (bố cục, dữ liệu, hành vi). Codex **không** sửa `apps/**`. Cần vẽ:

| ID | Nội dung |
|---|---|
| `ui.hud_atlas` | khung/nút HUD: thẻ người chơi (thường, đang tới lượt, đã ra), thanh trên, khung phải, nhật ký, ô chat, khung Kỹ năng & Vật phẩm, ô slot (thường/chọn/khóa), huy hiệu đếm, huy hiệu cấp, vương miện, khung + dải thanh năng lượng, nút điều hướng vuông, nút tròn nhỏ/lớn. **JSON ghi `slice` (9 lát) cho mọi frame co giãn** |
| `ui.hud_glow_atlas` | quầng sáng xúc xắc, vòng sáng lượt, lấp lánh, vệt sáng nút (trắng, code tô) |
| `ui.hud_icon_atlas` | users, clock, stopwatch, chart, clipboard, send, crown (trắng, code tô); không vẽ lại icon đã có |

## Ghi chú thiết kế
- Kính mờ xanh ngọc, viền sáng mảnh; người đang tới lượt viền vàng sáng. Giữ phong cách với `ui_kit` và `ui.cutin_frame`.
- **Không nhúng chữ** vào ảnh (tên, số, nhãn do giao diện vẽ bằng tiếng Việt đủ dấu). Chữ trên khung phải đọc được: #FFF8E6 trên nền xanh, #073F32 trên vàng/kem.
- Thẻ người chơi cần chỗ cho: avatar tròn bên trái, tên (1 dòng, có thể dài), 4 chấm quân bên dưới, huy hiệu ghế ở góc.
- Khung phải phải co giãn theo chiều cao để chứa: tên lượt, thanh năng lượng, xúc xắc (Board3D vẽ, không phải ảnh), nút Tung xúc xắc.
- Điện thoại dọc: các khung phải co lại được (slice) tới chiều ngang 320 px mà không méo viền.

## Chưa có trong game (Claude sẽ hỏi Owner, Codex **đừng** vẽ riêng)
Cấp độ người chơi (Lv.12), Nhiệm vụ, đồng hồ ván, bản tên "Thông tin". `level_badge` và nút `nav_button` vẽ sẵn để dùng khi có dữ liệu; chưa dùng thì không hiển thị.

Quy ước: tên frame đúng như bảng (chữ thường, gạch dưới); không sửa asset đã `INTEGRATED`.
