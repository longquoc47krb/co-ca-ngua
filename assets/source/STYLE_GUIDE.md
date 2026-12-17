# Hướng dẫn mỹ thuật và đóng gói · Hợp đồng 1.2

## Đồng quê tre nứa

Nắng sớm ấm, chiếu cói nâu đan xen, viền xanh lá, khung tre buộc lạt. Ô đường màu ngà sáng để nổi trên mặt chiếu. Sân rơm có hàng rào thấp, góc bàn có chậu đất nung, tre và đèn lồng. Mặt trống đồng ở tâm, xúc xắc màu gỗ tre, quà gói lá buộc lạt và chông tre. Giữ tên san_dinh để tương thích dữ liệu. Panorama ruộng lúa, mái rạ và lũy tre được làm mờ, giảm tương phản nửa dưới.

Ngựa men sứ ngà và bờm nâu là điểm nhấn. Màu ghế theo thứ tự #e0453a, #3b7de0, #f2b632, #3fae5a. Giữ vertex colors khi nạp GLB. Chỉ đổi màu material tint_primary, tạo bản sao trước khi tô riêng từng ghế. Bàn phẳng tại y=0, nhân x/z với 15/13 cho bản 56 ô. Đặt ô độc lập theo bản đồ. Đỉnh ô y=0.14, nền sân y=0.12. Xoay +X của ô gate hướng về tâm. Mặt xúc xắc +Y/−Y, +X/−X, +Z/−Z lần lượt là 1/6, 3/4, 2/5.

## Biểu cảm trực tiếp trên quân cờ

Claude Code dùng ui.emote_atlas để thay tạm hình billboard của quân được chọn khi nhận biểu cảm. Giữ vị trí, tỉ lệ, chiều lật và chuyển động hiện có, khôi phục sprite ban đầu khi hết hiệu ứng. Không cần vẽ thêm bong bóng hoặc emoji hệ thống. Bộ này thể hiện ngựa cơ bản đeo khăn. Nếu cần giữ áo khoác riêng, cần thêm hình tương ứng.

- Atlas 1024×512, đọc frames theo JSON. Hàng trên gồm laugh, joy, cool, angry. Hàng dưới gồm cry, thumbs_up, fire, horse. Mỗi khung 256×256, neo trên quân [0.5, 0.875] tính từ trên trái, tương ứng Sprite.center [0.5, 0.125] trong Three.js. Trong UI dùng neo giữa và ảnh màu gốc.
- Ảnh chính đã có màu. Muốn giữ màu ghế trên bàn, lấy cùng vùng của tint_mask. Với RGB và alpha chuẩn hóa 0–1, cách dựng mẫu dùng mix(rgb, seatRGB × min(1, 135/255 + 0.5 × rgb.b), mask.a) và giữ alpha gốc. Không nhân trực tiếp màu ghế lên khăn xanh. Nếu thiếu atlas hoặc mask, giữ sprite đang dùng.
- ui.icon_atlas, ui.skill_icon_atlas và ui.item_icon_atlas dùng RGB trắng, alpha thẳng. Tô bằng màu UI và giữ độ trong suốt. Xem [bộ icon](bamboo_icons.png) và [biểu cảm](bamboo_emotes.png).

## Dựng mẫu và kiểm tra

Từ thư mục gốc, tạo assets/source/candidate/bamboo nếu thiếu. Chạy lần lượt python assets/source/bamboo_pack.py, node assets/source/bamboo_icons.cjs, node assets/source/bamboo.mjs và node assets/source/bamboo_preview.cjs. Dùng Pillow, NumPy, Three.js và Playwright Chromium của workspace. Nguồn gốc là hình ngựa và panorama tạo bằng OpenAI ImageGen, các nét icon và hình học tự dựng. Các lệnh này chỉ tạo bản thử. Các script images.py, models.mjs và package.py cũ phục vụ bộ v1.

Xem [48 ô](bamboo_13.png) và [56 ô](bamboo_15.png) ở góc 3/4. Cảnh thử dùng 16 quân, 16 bóng, một xúc xắc, một gói quà và một bẫy. WebGLRenderer ghi nhận lần lượt 36.852 và 37.716 tam giác, 135 và 143 lượt vẽ. Đây là số đo của cảnh thử trên Chromium. Khi ghép thêm hiệu ứng, ưu tiên instancing cho ô và bóng. Nạp panorama và tài nguyên trận sau màn hình đầu để giữ giới hạn 3 MB ban đầu.

Chỉ đóng gói các ID được yêu cầu. Giữ nguyên file đã phát hành, tăng version khi làm lại. Theo [hợp đồng](../../docs/assets/ASSET_CONTRACT.md), chạy pnpm assets:validate trước và sau khi chuyển WIP sang READY. Không tự chuyển APPROVED hoặc INTEGRATED.

## Quân ngựa mặc áo khoác

Claude Code đọc [hướng dẫn triển khai 10 màu áo](COURIER_HANDOFF.md). [Mẫu vàng mới](horse_courier_yellow_base.png) thay mẫu đế xanh cũ. Men đế cùng màu chính của thân áo, giữ viền vàng kim. Không dùng logo hoặc tên hãng. Hiển thị dấu ghế riêng. Đã đóng gói [10 sprite áo khoác v1](courier_preview.png) ngày 18/12/2026. Dùng màu chính theo mã áo để tô thân áo và men đế.
