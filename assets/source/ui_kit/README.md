# Bộ giao diện Cờ Cá Ngựa · 18/12/2026

Bản nguồn theo ba bảng mẫu lobby, setup và match. Chưa đăng ký runtime. Dùng preview.png để đối chiếu. Nền và minh họa gốc tạo bằng OpenAI ImageGen theo hình game trong dự án. Nút và icon do Codex vẽ bằng Canvas. Chạy node assets/source/ui_kit/pack.cjs từ workspace để dựng lại từ ba PNG nguồn với Playwright đã cài trong dự án.

## Cách ghép

- sunrise.webp làm nền dọc, phủ kín màn hình, căn giữa. Thêm lớp chuyển sắc xanh #073F32 ở đáy để tăng tương phản. Giữ nội dung trong vùng an toàn.
- art/ gồm PNG trong suốt. Chỉ logo và victory có chữ. Với ngôn ngữ khác, dùng chữ giao diện thay thế. Số trên podium cố định. Tọa độ đặt chân ngựa hạng 1, 2, 3 lần lượt khoảng (50%, 12%), (18%, 38%), (82%, 41%) từ góc trái trên của ảnh bục.
- controls/ có PNG rời tương đương controls.png và controls.json. Chỉ chọn một hình thức nạp. Khung atlas tính theo pixel từ góc trên trái. Nút dài giữ hai đầu 72 px nguồn khi kéo ngang. Panel dùng kỹ thuật 9 lát, giữ góc 60 px nguồn. Hậu tố _down cho lúc nhấn. Nhãn do giao diện vẽ, chữ #073F32 trên vàng và kem, #FFF8E6 trên xanh. Giữ vùng chạm tối thiểu 44 px.
- navigation.png và navigation.json chứa 24 icon trắng 128 px, tô bằng màu chữ qua alpha. Icon âm thanh, camera, trò chuyện và tua nhanh có sẵn trong ui.icon_atlas. Dùng nhãn hỗ trợ đọc màn hình cho nút chỉ có icon.

## Chín màn hình

| Màn | Thành phần |
|---|---|
| Chào | logo, welcome, dice, gold, cream |
| Sảnh | create_room, join_room, dice, profile, settings và sprite áo đang mặc |
| Tủ đồ | card, selected, check, next, shirt và các sprite piece.horse.courier_* đã tô màu |
| Nhân vật | banner, panel, selected và character.c01 đến c08 dạng portrait, ui.skill_icon_atlas |
| Offline | panel, on, off, down, next, rules, dice |
| Phòng chờ | crown, copy, plus, card, shirt, rules |
| Trong trận | Board3D hiện có, bag, menu, gold_round, ui.emote_atlas, ui.skill_icon_atlas |
| Chiến thắng | victory, champion, podium, trophy, lá tre và sprite người về nhì, ba |
| Hồ sơ | edit, history, lock, profile, shirt, panel |

Không kèm lại tài nguyên đã phát hành. Nạp riêng ảnh chiến thắng khi cần. Bản ZIP chỉ chứa các tài nguyên xuất dùng, bản xem trước và hướng dẫn.
