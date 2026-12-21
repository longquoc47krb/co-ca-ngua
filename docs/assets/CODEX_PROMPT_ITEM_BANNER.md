# Prompt cho Codex — Băng dùng vật phẩm (A29)

Khi một người chơi dùng vật phẩm, game đã hiện một băng cùng kiểu với băng combo (hiện đang vẽ tạm bằng CSS): hào quang, hai cánh, huy hiệu chứa ảnh vật phẩm, khung tên, ngọc. Việc của Codex là thay bản tạm bằng tranh thật: **5 bộ lớp theo độ hiếm** và 1 gói tiếng. Không cần tranh riêng cho từng vật phẩm, ảnh vật phẩm đã có (`ui.item_art*`).

Làm theo `docs/assets/ASSET_CONTRACT.md`, ghi `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`. Không sửa mã trong `apps/` và `packages/`.

## Phong cách

Giống hệt chất lượng và chất liệu của băng combo A27 v2 (`assets/source/A27/v2/preview.png`): fantasy, kim loại chạm khắc, pha lê, ánh sáng viền. Nhưng **nhẹ hơn một bậc** vì vật phẩm được dùng thường xuyên: cánh ngắn hơn, ít hạt hơn. Năm bậc phải khác nhau về hình dáng, không chỉ đổi màu.

| Asset ID | Bậc | Màu chủ đạo | Gợi ý |
|---|---|---|---|
| `ui.item_banner_common` | Thường | `#CBD5E1` | bạc thép, gọn, cánh ngắn, ít hạt |
| `ui.item_banner_uncommon` | Khá | `#4ADE80` | đồng xanh và ngọc lục, cánh lá/gió |
| `ui.item_banner_rare` | Hiếm | `#38BDF8` | bạc và pha lê xanh, cánh pha lê, tia điện nhẹ |
| `ui.item_banner_epic` | Sử thi | `#B57BFF` | kim loại tím, cánh ma thuật, khung rộng hơn |
| `ui.item_banner_legendary` | Huyền thoại | `#FFC53D` | vàng khối, ruby, vương miện, cánh thiên mã, hào quang lớn nhất |

## Bảy lớp của mỗi bộ

Atlas WebP (`role: main`) + JSON (`role: atlas_data`), có `meta.width/height`, đệm ≥ 2px. Tên frame: aura, particles, wingLeft, wingRight, emblem, backplate, gemstone. `wingRight` giao đúng chiều phải (game không lật). Không cắt viền trong suốt của frame vì game đặt theo cả khung frame.

Hệ toạ độ 1536×768, bố cục `[x, y, rộng, cao]` (nguồn: `apps/web/src/announcer/itemLayout.json`):

| Frame | Ô | Ghi chú |
|---|---|---|
| `aura`, `particles` | 0, 0, 1536, 768 | game cộng sáng (`plus-lighter`); xuất 1024×512 là đủ |
| `wingLeft` | 56, 222, 500, 236 | gốc cánh ở mép phải dưới |
| `wingRight` | 980, 222, 500, 236 | gốc cánh ở mép trái dưới |
| `emblem` | 588, 90, 360, 360 | vòng huy hiệu, **tâm để tối/trống** |
| `backplate` | 47, 317, 1442, 356 | khung tên |
| `gemstone` | 737, 399, 62, 62 | ngọc dưới huy hiệu |

- Ảnh vật phẩm (hình tròn 220×220) do game đặt tại ô **658, 160, 220, 220**, nằm trên lớp `emblem` và dưới `backplate`.
- Tên vật phẩm do game vẽ, giữa khung, tâm tại y = 540, rộng tối đa 970: để vùng này phẳng và tối để chữ vàng đọc rõ.
- Tên người dùng và câu mô tả nằm dưới khung, do game vẽ. Không vẽ vào ảnh.
- Cần đổi bố cục thì ghi đề xuất vào `assets/source/A29/layout.json` và báo Claude.

## Âm thanh

`audio.item_banner_sfx`: 5 clip `common`, `uncommon`, `rare`, `epic`, `legendary` (OGG + MP3), 0,5–1,2 giây, mạnh dần. Không có giọng đọc. Âm gốc hoặc giấy phép thương mại.

## Giao nộp

Giao từng bộ một cũng được: game nạp cái nào có, phần còn lại dùng bản tạm. Kèm `assets/source/A29/`: lớp gốc, ảnh xem trước cả 5 bậc trên nền tối và nền bàn cờ, `SOURCES.md`.

Xem thử trong game: chơi với máy, bật chế độ thử nghiệm (chạm 7 lần tiêu đề "Chơi với máy"), thêm vật phẩm bậc cần xem vào túi rồi dùng.
