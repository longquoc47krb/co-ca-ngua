# Prompt cho Codex — hiệu ứng vật phẩm tác động lên quân ngựa (A23)

Chủ dự án muốn khi vật phẩm tác động lên quân ngựa thì nhìn thấy ngay trên quân đó. Làm chung phong cách và ràng buộc với A22 (`docs/assets/CODEX_PROMPT_PIECE_FX.md`). Theo `docs/assets/ASSET_CONTRACT.md`, ghi `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`.

## Đã có, không cần làm lại
Hiệu ứng phát một lần lúc dùng vật phẩm (`vfx.fx_*`) và khiên (`vfx.shield`). A23 là phần **còn lại trên quân** và vài cú tác động chưa có hình riêng.

## Tám request (chi tiết trong `ASSET_REQUESTS.json`)

| ID | Vật phẩm | Kiểu | Khung |
|---|---|---|---|
| `vfx.aura_slow` | Dây Trói Chân, Gông Nặng | lặp suốt hiệu lực | 4×4, 12 fps |
| `vfx.aura_silence` | Khóa Miệng | lặp | 4×4, 12 fps |
| `vfx.aura_armor` | Áo Giáp Vàng | lặp | 4×4, 12 fps |
| `vfx.aura_sleep` | Bùa Đóng Băng | lặp | 4×4, 12 fps |
| `vfx.aura_reverse` | Bùa Đi Ngược | lặp | 4×4, 12 fps |
| `vfx.hit_cleanse` | Bùa Thanh Tẩy | một lần | 4×3, 18 fps |
| `vfx.hit_shield_break` | Búa Phá Khiên | một lần | 4×3, 18 fps |
| `vfx.trail_speed` | Giày Thần Tốc, Bùa Thêm Một Điểm | một lần, lặp lại dọc đường | 4×3, 18 fps |

## Ràng buộc
- Ô 256 px, `anchor` [0.5, 0.75] là chân quân; quân cao khoảng 80 px trên màn hình.
- Một quân có thể chịu nhiều hiệu ứng cùng lúc: mỗi quầng chiếm một vùng riêng (chậm ở chân, câm lặng trên đầu, giáp quanh thân, ngủ ở thân dưới, đi ngược dưới đất) và không đặc kín.
- Nền bàn sáng: tránh trắng thuần. Không chữ, số, watermark.
- Nguồn vào `assets/source/A23/`, kèm `preview.png` đặt từng hiệu ứng cạnh quân ngựa.
