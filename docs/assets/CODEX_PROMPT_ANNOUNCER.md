# Prompt cho Codex — Combo Announcer (A27)

Game đã có hệ thống lời bình khi đá quân. Nó chạy được mà chưa cần asset (băng và hạt vẽ bằng CSS/canvas, không có giọng đọc). Việc của Codex là giao 5 asset dưới đây. Làm theo `docs/assets/ASSET_CONTRACT.md`, ghi `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`.

Contract khác đề xuất ban đầu (`assets/announcer/manifest.json`): dự án dùng **một manifest chung** và Asset ID, nên không tạo thư mục hay manifest riêng. Tiêu đề, màu, thời lượng, ưu tiên nằm trong `packages/content/packs/announcer.json` (Claude quản lý).

## Năm asset

| Asset ID | Dạng | Tên frame / tệp |
|---|---|---|
| `ui.announcer_banners` | atlas 2048×768, ô 512×192 | 15 event id |
| `ui.announcer_emblems` | atlas 768×768, ô 192 | 15 event id |
| `vfx.announcer_particles` | atlas 1024×128, ô 128 | 8 tên preset |
| `audio.announcer_voice` | OGG + MP3 | 15 event id |
| `audio.announcer_sfx` | OGG + MP3 | 15 event id |

Ngân sách và tiêu chí nghiệm thu nằm trong `ASSET_REQUESTS.json`. Giao từng asset một cũng được: game nạp cái nào có, phần còn lại dùng bản dự phòng.

## 15 event id

| Event id | Chữ game vẽ | Màu chủ đạo | Gợi ý hình |
|---|---|---|---|
| `first_kick` | FIRST KICK | `#34D399` | móng ngựa đầu tiên |
| `double_kick` | DOUBLE KICK | `#38BDF8` | hai móng, tia xanh |
| `triple_kick` | TRIPLE KICK | `#A78BFA` | sét tím |
| `quadra_kick` | QUADRA KICK | `#FB923C` | sóng xung kích cam |
| `penta_kick` | PENTA KICK | `#EF4444` | nổ đỏ, lửa, tàn vàng |
| `hexa_kick` | HEXA KICK | `#EAB308` | sét vàng, đầu ngựa năng lượng |
| `godlike` | GODLIKE | `#FBBF24` | tia thần, vương miện vàng |
| `legendary` | LEGENDARY | `#FCD34D` | hào quang vàng nhiều màu, pháo giấy |
| `revenge` | REVENGE | `#F43F5E` | móng ngựa đỏ quay ngược |
| `shutdown` | SHUTDOWN | `#94A3B8` | xích đứt |
| `wipeout` | WIPEOUT | `#F97316` | đường đua bị quét sạch |
| `dream_crusher` | DREAM CRUSHER | `#C084FC` | cổng chuồng nứt |
| `not_today` | NOT TODAY | `#2DD4BF` | khiên chặn móng |
| `first_finish` | FIRST FINISH | `#4ADE80` | cờ đích |
| `victory` | VICTORY | `#FFD700` | cúp và đầu ngựa |

Preset hạt: `burst`, `blue_energy_burst`, `purple_lightning`, `orange_shockwave`, `red_explosion`, `gold_lightning`, `divine_rays`, `legendary_burst`.

## Ràng buộc từ game
- Băng nằm phía trên giữa bàn cờ, bị co giãn theo độ dài chữ (khoảng 2.2:1 đến 3.2:1); trên điện thoại ngang chữ nhỏ lại và ẩn huy hiệu.
- Game vẽ chữ, tên người chơi và số lần đá. Ảnh **không** chứa chữ hay số.
- Không nhấp nháy sáng mạnh, không trắng thuần trên diện rộng.
- Âm thanh: chỉ âm gốc hoặc giấy phép thương mại; không sao chép giọng/nhạc hiệu của game khác.

## Gói lớp A27 v2 (15 request `ui.announcer_layers_<event id>`)

Game đã có renderer nhiều lớp. Bản chính thức chỉ tải qua manifest, nên cần đóng gói lớp nguồn thành atlas runtime:

- Mỗi event một asset `ui.announcer_layers_<event id>`, `type: atlas`, `role: main` (WebP) và `atlas_data` (JSON), `meta.width/height`.
- Frame: `aura`, `particles`, `wingLeft`, `wingRight`, `emblem`, `backplate`, `gemstone`, lấy từ các tệp WebP (`aura.webp`, `particles.webp`, `wing_left.webp`, `wing_right.webp`, `emblem.webp`, `backplate.webp`, `gemstone.webp`) trong `assets/source/A27/v2/{combo,special}/<event id>/`.
- Đệm ≥ 2px giữa các frame; không cắt viền trong suốt, không lật, không đổi tỉ lệ.
- Bố cục (rect, pivot, chữ) game đã chép từ `layers.json` vào `apps/web/src/announcer/layout.json`. Nếu đổi bố cục thì báo Claude.
- Giao từng event một cũng được.

Cần bổ sung thêm: `assets/source/A27/v2/SOURCES.md` phải nêu đúng giọng nữ đang dùng.

## Liên quan asset A23
Biểu ngữ combo cũ (Song Cước / Tam Cước / Liên Hoàn Cước) đã được thay bằng hệ thống này, game không còn dùng `ui.combo_banner`. Vẫn dùng `vfx.combo_burst`, `vfx.combo_trail`, `vfx.combo_confetti`. Giữ nguyên tệp đã phát hành.
