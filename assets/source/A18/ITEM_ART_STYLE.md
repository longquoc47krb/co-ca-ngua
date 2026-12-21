# A18 · Mỹ thuật vật phẩm

19 vật phẩm giữ nguyên ID, công dụng và độ hiếm. Hình mới dùng ánh sáng viền, nền tối và một chủ thể lớn. Vàng cho may mắn, xanh ngọc cho cơ động, xanh lá cho thanh tẩy, tím cho khống chế và cam cho va đập. Khiên đá tròn màu đồng, Khiên Dày có dáng dài và lõi tím.

Hai tấm nguồn a.png và b.png được tạo bằng OpenAI ImageGen. pack.cjs tách ô và phóng lên canvas master 1024 px. Bản sao ba atlas cũ nằm trong backup/. Không chạy lại script trên bản đã phát hành.

## Ghép vào game

Dùng ui.item_art v1. Bỏ tiền tố item. khỏi ID, thêm .webp. Túi đồ dùng 128/, tooltip dùng 256/, bàn cờ dùng board/ 256 px có alpha. Giữ màu gốc. Ghép fx/active.webp khi dùng và fx/pickup.webp khi nhặt, neo ở tâm. Giao diện phụ trách viền chọn, làm xám và hồi chiêu. Giữ các atlas mask làm dự phòng.

contact.png theo thứ tự A18, hai ô cuối là hiệu ứng. before_after.png hiển thị từng nhóm gồm mask cũ, bản màu 32, 48, 64 px và bản bàn cờ trên nền gỗ. Đây là bản kiểm tra riêng trước khi tích hợp.

## A19 · Kỹ năng nhân vật

Huy hiệu tròn có nền tối, góc ngoài trong suốt và viền sáng theo nguyên tố. Giữ màu gốc. Dùng ui.skill_art v1, bỏ tiền tố skill. khi tra tên WebP. Chọn 128/ cho nút và 256/ cho thẻ chi tiết. Tám ID theo thứ tự A19 là thuc_ngua, khien_men, gieo_lai, hat_lui, re_cuon, dong_bang, song_nguoc và ao_lua. Các kỹ năng khác giữ hình dự phòng.

Xem ../A19/contact.png, ../A19/before_after.png và ../A19/size_check.png. Bảng kiểm tra dùng WebP 128 px hiển thị ở 32, 48 và 64 px trong trình duyệt. Bản sao atlas kỹ năng v1, v2 nằm trong ../A19/backup/.

## Bàn giao ngày 19/12/2026

Khôi phục ui.item_icon_atlas_c từ backup và đăng ký ba bộ A17–A19. Giữ nguyên toàn bộ atlas cũ. Để dùng mask riêng cho bùa khi thiếu tranh màu, ghép ui.item_icon_atlas_c vào theme và đổi presentation.icon đang dùng scroll theo bảng sau.

| Vật phẩm | Frame |
|---|---|
| item.phu_thuc_ngua | charm_move |
| item.phu_khien_men | charm_stone |
| item.phu_gieo_lai | charm_reroll |
| item.phu_hat_lui | charm_push |
| item.phu_re_cuon | charm_root |
| item.phu_dong_bang | charm_ice |
| item.phu_song_nguoc | charm_reverse |
| item.phu_ao_lua | charm_swap |

## A20 · Kỹ năng nhân vật V3

Dùng ui.skill_art v2. Mỗi huy hiệu tròn có nền tối, viền nguyên tố và góc trong suốt. Giữ màu gốc, dùng ảnh 128 px cho nút và 256 px cho thẻ chi tiết. Tra theo ID kỹ năng bỏ tiền tố skill. Thư mục v1 giữ nguyên. Các bản sao A19 trong v2 được mã hóa lại cùng A20 ở chất lượng WebP 73 để cả bộ nằm trong 307.200 byte.

| Tệp mới | Kỹ năng | Dấu hiệu nhận biết |
|---|---|---|
| wind_stride | Phong Hành | Giày vải với hai luồng gió ngọc |
| stone_retribution | Phản Chấn | Khiên đá tròn và sóng chấn động vàng đồng |
| dual_fate | Song Mệnh | Hai xúc xắc giữa mây bạc |
| chain_lightning | Lôi Điện Liên Hoàn | Sét vàng nối ba điểm trên nền tím |
| root_zone | Vùng Cấm | Rễ xanh vây ba ô |
| frost_mark | Hàn Ấn | Hoa tuyết pha lê và vệt băng |
| water_phantom | Thủy Ảnh | Hai bóng ngựa bằng nước |
| flame_dragon_rush | Hỏa Long Xung Kích | Đầu rồng và đuôi lửa cam đỏ |

Nguồn ImageGen trong ../A20/source.png và prompt.txt. Xem contact.png theo thứ tự bảng từ trái sang phải. before_after.png đối chiếu ảnh A19 với ảnh A20 ở 32, 48 và 64 px.

## A25 · 20 vật phẩm đồng quê

Dùng ui.item_art_v3 cho tranh màu. Với khóa item_art.<frame>, lấy phần sau dấu chấm và tìm 128/<frame>.webp cho túi đồ hoặc 256/<frame>.webp cho bảng chi tiết. Bỏ tiền tố item. nếu đầu vào là ID vật phẩm. Giữ nguyên màu tranh. Viền đã có sẵn theo độ hiếm, tránh vẽ chồng thêm viền.

| Độ hiếm | Viền | Số thứ tự trong bảng A25 |
|---|---|---|
| Thường | Bạc #bfccd4 | 1–4 |
| Ít gặp | Xanh lá #7be495 | 5–9 |
| Hiếm | Xanh lam #5ec8ff | 10–14 |
| Sử thi | Tím #d18bff | 15–17 |
| Huyền thoại | Vàng #ffd45e | 18–20 |

Khi cần mask hoặc tranh chưa tải, tra presentation.icon theo tên frame trong ui.item_icon_atlas_d. Lưới 4 cột × 5 hàng theo thứ tự A25. Tô màu theo ngữ cảnh. Thiên Ấn dùng hình rồng trên đế vuông, không có chữ.

Hai tranh nguồn OpenAI ImageGen a.png và b.png cùng bộ nét tự vẽ trong pack.cjs nằm ở assets/source/A25/. contact.png ghép tranh với mask. sizes.png đối chiếu mask 20 px và tranh 32, 48, 64 px.

## A27 · 26 vật phẩm và tường chắn

Tra ui.item_art_v4 theo 128/<frame>.webp hoặc 256/<frame>.webp. Tranh đã có viền độ hiếm theo bảng A25, giữ nguyên màu. Các vật phẩm dùng lại ảnh cũ vẫn tra trong các gói trước. Bình hút khí và trận hút linh cùng có luồng sáng ngọc. Hai cấp ngưng đọng dùng tinh thể hổ phách đơn và mặt dây chuyền hổ phách có bướm.

Tranh gốc OpenAI ImageGen ở A27/a.png và b.png. A27/pack.cjs tạo WebP, contact.png và sizes.png. Tường chắn dùng A27/wall.png với ánh sáng động dựng bằng A26/pack.cjs. Đặt vfx.barrier_tile ở tâm một ô, phát lặp 8 khung ở 8 fps.
