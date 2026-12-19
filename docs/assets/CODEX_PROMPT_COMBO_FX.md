# Prompt cho Codex — hiệu ứng combo đá liên tiếp (A23)

Chủ dự án muốn hiệu ứng khi một người đá nhiều quân trong cùng một lượt (kể cả lượt tung thưởng) có tay nghề riêng. Làm theo `docs/assets/ASSET_CONTRACT.md`, ghi `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`. Phong cách theo `docs/assets/CODEX_PROMPT_VFX_V2.md` (raster nhiều lớp, lõi sáng, quầng mềm, hạt tách lớp, không viền mực kiểu sticker).

## Cơ chế trong game
Từ lần đá thứ hai trong một lượt hiện biểu ngữ combo, âm thanh tăng dần và vụ nổ vàng tại ô quân bị đá; từ lần thứ ba có thêm pháo giấy.

| Số lần đá | Tên | Mức |
|---|---|---|
| 2 | Song Cước | 1 |
| 3 | Tam Cước | 2 |
| 4 trở lên | Liên Hoàn Cước | 3 |

## Bốn request (chi tiết trong `ASSET_REQUESTS.json`)
| ID | Dùng cho | Khung | Ngân sách |
|---|---|---|---|
| `vfx.combo_burst` | vụ nổ vàng tại ô quân bị đá, 3 hàng theo mức | lưới 8x3, ô 256, 18 fps, không lặp | 450 KB |
| `vfx.combo_trail` | vệt năng lượng nối ô đá trước và ô đá sau | 4 hàng 1024x128, 24 fps, lặp | 200 KB |
| `ui.combo_banner` | dải băng cho biểu ngữ, 3 mức, KHÔNG chữ | 3 ô 512x384 | 150 KB |
| `vfx.combo_confetti` | 8 mẫu hạt giấy kim tuyến | 8 ô 128 | 100 KB |

## Ràng buộc từ game
- Quân ngựa cao khoảng 80 px trên màn hình; hiệu ứng **không che mặt ngựa** và đọc được ở cỡ đó.
- Nền bàn cờ sáng (ô màu kem): tránh trắng thuần, dùng vàng–cam đậm có viền sáng.
- Ba mức phải phân biệt được bằng mắt: lớn hơn, nhiều lớp hơn, rực hơn; Liên Hoàn Cước có hào quang.
- Biểu ngữ: chữ do game vẽ (tiếng Việt có dấu), nên vùng giữa dải băng để trống, tương phản đủ cho chữ trắng viền tối.
- Không chữ, số, watermark; kèm nguồn vào `assets/source/A23/` và một ảnh `preview.png` đặt hiệu ứng cạnh quân ngựa trên ô bàn cờ.
- Âm thanh combo hiện do code tạo; không cần giao âm thanh.
