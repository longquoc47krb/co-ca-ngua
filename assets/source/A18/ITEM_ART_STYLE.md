# A18 · Mỹ thuật vật phẩm

19 vật phẩm giữ nguyên ID, công dụng và độ hiếm. Hình mới dùng ánh sáng viền, nền tối và một chủ thể lớn. Vàng cho may mắn, xanh ngọc cho cơ động, xanh lá cho thanh tẩy, tím cho khống chế và cam cho va đập. Khiên đá tròn màu đồng, Khiên Dày có dáng dài và lõi tím.

Hai tấm nguồn a.png và b.png được tạo bằng OpenAI ImageGen. pack.cjs tách ô và phóng lên canvas master 1024 px. Bản sao ba atlas cũ nằm trong backup/. Không chạy lại script trên bản đã phát hành.

## Ghép vào game

Dùng ui.item_art v1. Bỏ tiền tố item. khỏi ID, thêm .webp. Túi đồ dùng 128/, tooltip dùng 256/, bàn cờ dùng board/ 256 px có alpha. Giữ màu gốc. Ghép fx/active.webp khi dùng và fx/pickup.webp khi nhặt, neo ở tâm. Giao diện phụ trách viền chọn, làm xám và hồi chiêu. Giữ các atlas mask làm dự phòng.

contact.png theo thứ tự A18, hai ô cuối là hiệu ứng. before_after.png hiển thị từng nhóm gồm mask cũ, bản màu 32, 48, 64 px và bản bàn cờ trên nền gỗ. Đây là bản kiểm tra riêng trước khi tích hợp.
