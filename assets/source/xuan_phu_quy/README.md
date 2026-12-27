# Xuân Phú Quý

Bộ v1 gồm 12 GLB và 3 WebP. Mẫu arena.xuan-phu-quy.json chỉ dùng để bàn giao. Khi tích hợp cần đặt scene.lift = 41 và scene.liftPortrait = 27, giữ hideCorners vì board đã có bốn đèn. Trụ corner_decor chỉ là phương án dự phòng. Dùng wallDecor để đặt chậu hoa.

## Kiểm tra vị trí

Ảnh far có bờ xa khoảng y=504, sân bắt đầu tại y=537 trên ảnh 2560 × 1440. preview.cjs dùng Three.js nạp file runtime với camera mặc định cho bàn 13 × 13, cách tính cover và dịch nền của game. Khoảng sân tính từ bờ hồ đến mép tường cao 0,27, không tính phần đèn nhô lên. Chưa thử trực tiếp trong trận có HUD, khi zoom thủ công hay xoay bàn.

| Bản ghép | Khung | Khoảng sân (px) |
|---|---|---:|
| xuan_phu_quy_concept_preview.png | 1600 × 900 | 12,7 |
| wide.png | 1904 × 920 | 13,0 |
| classic.png | 1280 × 960 | 32,3 |
| tablet.png | 800 × 820 | 31,4 |
| portrait.png | 540 × 1080 | 151,7 |

## Nguồn

reference.png do chủ dự án cung cấp. Các ảnh *_original.png tạo bằng OpenAI ImageGen. models.mjs dựng hình bằng Three.js, dùng lại hình học xúc xắc và cơ cấu cổng của Phố Việt với bảng màu mới. Đế xúc xắc ở giữa bàn tách riêng khỏi xúc xắc. Các ảnh tên model là ảnh chụp từng GLB, models.png là bản tổng hợp. Màu xanh ngọc trên ảnh ô và bệ minh họa tint_primary.

Chạy node assets/source/xuan_phu_quy/preview.cjs từ gốc repo để kiểm tra lại bằng Chrome và Playwright. checks.json lưu giới hạn từng mẫu và tọa độ màn hình. layers.cjs và models.mjs là nguồn dựng v1, cần đổi thư mục phiên bản trước khi tạo bản phát hành mới. requests.cjs và publish.cjs là công cụ nhập một lần cho v1.
