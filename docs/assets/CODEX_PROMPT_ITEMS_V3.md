# Prompt cho Codex — 20 vật phẩm mới (A25)

Đọc `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` (mục `ui.item_icon_atlas_d` và `ui.item_art_v3`), `docs/assets/CODEX_PROMPT_ITEM_ART.md`, `docs/assets/CODEX_PROMPT_ITEM_ICONS_UNIQUE.md`. Sản xuất vào `assets/runtime/ui/`, cập nhật `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`. **Phong cách giống các vật phẩm trước.**

## Danh sách (năng lượng tiêu hao theo độ hiếm: thường 10, ít gặp 15, hiếm 20, sử thi 30, huyền thoại 40)

| # | Frame / ID | Tên | Độ hiếm | Năng lượng | Hiệu ứng | Cơ chế | Gợi ý hình |
|---|---|---|---|---|---|---|---|
| 1 | `firecracker_rat` | Pháo Chuột | common | 10 | Đẩy lùi quân địch 2 ô | move_by | pháo chuột đang cháy ngòi, hình con chuột nhỏ |
| 2 | `wind_sandal` | Dép Gió | common | 10 | Giảm 1 điểm xúc xắc (để vào ô cần chính xác) | modify_die | đôi dép cỏ có cánh gió nhỏ |
| 3 | `thorn_clamp` | Kẹp Gai | common | 10 | Đặt bẫy kẹp: địch dừng ở ô đó bị lùi 3 ô | place_trap | cái kẹp gai há miệng |
| 4 | `cool_water` | Nước Mát | common | 10 | Gỡ 1 hiệu ứng bất lợi khỏi quân mình | cleanse | bình sành rót giọt nước |
| 5 | `fishing_net` | Lưới Bắt Cá | uncommon | 15 | Quân địch bị Chậm 2 lượt | status | tấm lưới đánh cá xòe tròn có phao |
| 6 | `straw_hat` | Nón Lá | uncommon | 15 | Khiên 1 lượt cho quân mình | shield | chiếc nón lá nhìn nghiêng |
| 7 | `incense` | Nén Hương | uncommon | 15 | Hồi 20 năng lượng (miễn phí năng lượng như Bình Năng Lượng) | energy_restore | nén hương cắm bát, khói cuộn |
| 8 | `lucky_coin` | Đồng Xu May Mắn | uncommon | 15 | Tung lại xúc xắc và giữ kết quả cao hơn | reroll_keep_best (op mới) | đồng xu tròn lỗ vuông có tia sáng |
| 9 | `hook_rope` | Móc Kéo | uncommon | 15 | Quân mình tiến thêm 2 ô | move_by | móc câu có dây cuộn |
| 10 | `mirror` | Gương Phản Chiếu | rare | 20 | Phản lại hiệu ứng khống chế kế tiếp về kẻ tung | reflect (status mới) | gương đồng tròn có viền hoa |
| 11 | `thunder_drum` | Trống Sấm | rare | 20 | Quân địch và các quân địch trong 3 ô quanh nó bị Chậm 1 lượt | status vùng (op mới) | trống da có tia sét |
| 12 | `hourglass` | Đồng Hồ Cát | rare | 20 | Giảm 2 lượt hồi chiêu kỹ năng | cooldown_reduce (op mới) | đồng hồ cát cát vàng chảy |
| 13 | `compass` | La Bàn | rare | 20 | Quân mình tiến ngay 3 ô | move_by | la bàn tròn kim chỉ |
| 14 | `smoke_bomb` | Bom Khói | rare | 20 | Quân mình không bị chọn làm mục tiêu trong 1 vòng | stealth (status mới) | quả bom tròn cuộn khói |
| 15 | `dragon_scale` | Vảy Rồng | epic | 30 | Khiên 2 lượt và miễn khống chế | shield + status | chiếc vảy rồng lớn lấp lánh |
| 16 | `storm_flag` | Cờ Bão | epic | 30 | Đẩy lùi quân địch 5 ô và Chậm 1 lượt | move_by + status | lá cờ bay trong gió xoáy |
| 17 | `phoenix_feather` | Lông Phượng | epic | 30 | Nếu quân bị bắt trong 2 lượt tới, hồi sinh ngay ở ô xuất phát | revive (status mới) | chiếc lông phượng lửa |
| 18 | `time_lotus` | Sen Thời Gian | legendary | 40 | Được thêm một lượt thưởng ngay sau lượt này | extra_turn (op mới) | đóa sen nở có vòng đồng hồ |
| 19 | `swap_jade` | Ngọc Hoán Vị | legendary | 40 | Đổi chỗ hai quân bất kỳ trên bàn (kể cả hai quân địch) | swap mở rộng | viên ngọc có hai mũi tên đổi chiều |
| 20 | `heaven_seal` | Thiên Ấn | legendary | 40 | Quân địch bị Ngủ 2 lượt và Câm lặng 2 lượt | sleep + status | ấn vàng khắc chữ phát sáng |

## 1. `ui.item_icon_atlas_d` — icon đặc một màu trắng
- PNG + atlas JSON, **1024×1280, lưới 4×5, ô 256×256**, ≤ 200 KB, nền trong suốt.
- Cùng nét, độ dày, kiểu bo tròn với `ui.item_icon_atlas`, `_b`, `_c`; hình đặc một màu trắng (dùng làm mask, code tô màu theo độ hiếm).
- Tên frame đúng cột `Frame / ID` ở trên, theo thứ tự hàng.
- Silhouette mỗi icon khác hẳn 20 icon này và các icon cũ; đọc được ở 20 px.

## 2. `ui.item_art_v3` — ảnh màu 20 vật phẩm
- Mỗi vật phẩm một tệp `webp` 256×256 (tối ưu 128×128), ≤ 300 KB, theo ID `item_art.<frame>`.
- Cùng phong cách `ui.item_art`: stylized fantasy, ánh sáng viền, nền tối, một chủ thể lớn; **viền/huy hiệu màu theo độ hiếm** như các vật phẩm trước.
- Không chữ, số, watermark, logo. Kèm contact sheet và mục A25 trong `ITEM_ART_STYLE.md`.

Khi xong báo lại để Claude khai báo vật phẩm trong `items.json`, bổ sung các op/status mới ở engine và thêm atlas vào theme.
