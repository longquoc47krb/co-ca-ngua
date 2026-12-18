# Hướng dẫn mỹ thuật và đóng gói · Hợp đồng 1.2

## Đồng quê tre nứa

Nắng sớm ấm, chiếu cói nâu đan xen, viền xanh lá, khung tre buộc lạt. Ô đường màu ngà sáng để nổi trên mặt chiếu. Sân rơm có hàng rào thấp, góc bàn có chậu đất nung, tre và đèn lồng. Mặt trống đồng ở tâm, xúc xắc màu gỗ tre, quà gói lá buộc lạt và chông tre. Giữ tên san_dinh để tương thích dữ liệu. Panorama ruộng lúa, mái rạ và lũy tre được làm mờ, giảm tương phản nửa dưới.

Ngựa men sứ ngà và bờm nâu là điểm nhấn. Màu ghế theo thứ tự #e0453a, #3b7de0, #f2b632, #3fae5a. Giữ vertex colors khi nạp GLB. Chỉ đổi màu material tint_primary, tạo bản sao trước khi tô riêng từng ghế. Bàn phẳng tại y=0, nhân x/z với 15/13 cho bản 56 ô. Đặt ô độc lập theo bản đồ. Đỉnh ô y=0.14, nền sân y=0.12. Xoay +X của ô gate hướng về tâm. Mặt xúc xắc +Y/−Y, +X/−X, +Z/−Z lần lượt là 1/6, 3/4, 2/5.

## Biểu cảm trực tiếp trên quân cờ

Trên bàn, dùng `piece.horse.emote_overlay` v1 cho ngựa mặc định và áo khoác. Ghép frame sau nếu có, quân đã tô màu, rồi frame trước. Lật ngang cả kết quả. Giữ `ui.emote_atlas` v1 cho chat.

- Atlas 1024×1024, mỗi ô 256×256. Hai hàng đầu gồm laugh, joy, cool, angry, cry, thumbs_up, fire, horse. Hàng ba có fire_back và horse_back. Đọc vị trí theo JSON. Không tô màu lớp biểu cảm.
- Trên canvas 512×512, dùng (x, y, tỉ lệ) lần lượt là (0, 0, 1) cho áo theo mẫu xanh ngọc, (25, 9, 0.89) cho vàng và (6, 5, 1.02) cho mặc định. Đầu dừng ở y=112 trong ô, giữ viền dưới mõm của quân gốc.
- Chạy `node assets/source/overlay.cjs` để dựng [24 bản ghép và mẫu lật ở 64 px](overlay_preview.png). Nếu thiếu lớp biểu cảm, giữ sprite hiện tại.
- ui.icon_atlas, ui.skill_icon_atlas và ui.item_icon_atlas dùng RGB trắng, alpha thẳng. Tô bằng màu UI và giữ độ trong suốt. Xem [bộ icon](bamboo_icons.png) và [biểu cảm](bamboo_emotes.png).

## Dựng mẫu và kiểm tra

Từ thư mục gốc, tạo assets/source/candidate/bamboo nếu thiếu. Chạy lần lượt python assets/source/bamboo_pack.py, node assets/source/bamboo_icons.cjs, node assets/source/bamboo.mjs và node assets/source/bamboo_preview.cjs. Dùng Pillow, NumPy, Three.js và Playwright Chromium của workspace. Nguồn gốc là hình ngựa và panorama tạo bằng OpenAI ImageGen, các nét icon và hình học tự dựng. Các lệnh này chỉ tạo bản thử. Các script images.py, models.mjs và package.py cũ phục vụ bộ v1.

Xem [48 ô](bamboo_13.png) và [56 ô](bamboo_15.png) ở góc 3/4. Cảnh thử dùng 16 quân, 16 bóng, một xúc xắc, một gói quà và một bẫy. WebGLRenderer ghi nhận lần lượt 36.852 và 37.716 tam giác, 135 và 143 lượt vẽ. Đây là số đo của cảnh thử trên Chromium. Khi ghép thêm hiệu ứng, ưu tiên instancing cho ô và bóng. Nạp panorama và tài nguyên trận sau màn hình đầu để giữ giới hạn 3 MB ban đầu.

Chỉ đóng gói các ID được yêu cầu. Giữ nguyên file đã phát hành, tăng version khi làm lại. Theo [hợp đồng](../../docs/assets/ASSET_CONTRACT.md), chạy pnpm assets:validate trước và sau khi chuyển WIP sang READY. Không tự chuyển APPROVED hoặc INTEGRATED.

## Quân ngựa mặc áo khoác

Claude Code đọc [hướng dẫn triển khai 10 màu áo](COURIER_HANDOFF.md). [Mẫu vàng mới](horse_courier_yellow_base.png) thay mẫu đế xanh cũ. Men đế cùng màu chính của thân áo, giữ viền vàng kim. Không dùng logo hoặc tên hãng. Hiển thị dấu ghế riêng. Đã đóng gói [10 sprite áo khoác v1](courier_preview.png) ngày 18/12/2026. Dùng màu chính theo mã áo để tô thân áo và men đế.
