Bạn là người làm asset cho game Cờ Cá Ngựa. Đọc `AGENTS.md`, `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` và `assets/source/STYLE_GUIDE.md`, rồi làm request `piece.horse.emote_overlay`.

## Một bộ nét mặt cho mọi con ngựa
Hiện chỉ ngựa mặc định đổi nét mặt. Ngựa mặc áo khoác thì không. Thay vì vẽ riêng từng áo, làm **một** atlas lớp nét mặt; game tự ghép lên sprite của con ngựa đang dùng:

1. khung `<tên>_back` (nếu có) vẽ **sau** sprite quân;
2. sprite quân đã tô màu áo;
3. khung `<tên>` vẽ **trước**.

## Quy cách
- Atlas 1024x1024, lưới 4x4 ô 256x256, thư mục `piece/horse_emote_overlay/v1/`.
- Hai file: `main` (PNG RGBA) và `atlas_data` (`{"frames": {...}}`). Không cần `tint_mask`.
- Tên frame: `laugh`, `joy`, `cool`, `angry`, `cry`, `thumbs_up`, `fire`, `horse`, và tùy chọn các frame `_back` cho phần nằm sau (ví dụ `fire_back` là quầng lửa, `horse_back` là đuôi và bụi).
- Mỗi ô là cả khung sprite 512x512 của `piece.horse.courier_teal` v1 thu đúng một nửa. Đặt đè ô lên sprite thì đầu phải trùng khít.
- Khung trước chứa đầu hoàn chỉnh (mặt, tai, bờm trước trán) đủ che kín mặt cũ, cùng tay và hiệu ứng nếu có. Không vẽ thân, áo, đế. Đầu và cổ dừng trên y = 112 của ô (mép cổ áo), làm mờ mép 2–4 px.
- Tối đa 1 MB.

## Căn chỉnh game đã có sẵn
Game bù độ lệch đầu của hai con ngựa khác chuẩn, tính trên sprite 512: ngựa mặc định x=6, y=5, tỉ lệ 1.02; áo Vàng x=25, y=9, tỉ lệ 0.89. Codex chỉ cần vẽ theo đầu chuẩn, không làm bản riêng.

## Kiểm tra trước khi giao
- Ghép thử cả tám nét lên `horse_courier_teal`, `horse_courier_yellow` và `horse_base` (áp độ lệch ở trên), lưu ảnh xem trước vào `assets/source/`. Nếu con nào còn lộ mặt cũ, ghi vào `notes`.
- Không sửa file đã phát hành (`ui.emote_atlas` vẫn dùng cho khung chat), `apps/**`, `packages/**`, `ASSET_REQUESTS.json`.
- Chạy `pnpm assets:validate` trước và sau khi chuyển `READY`.
