# Bàn giao Claude Code · Quân ngựa mặc áo khoác

Cập nhật 18/12/2026 · Chỉ thay ngoại hình ngựa cơ bản. Giữ nguyên luật và kỹ năng M3.

## Trạng thái

[Manifest](../../docs/assets/ASSET_MANIFEST.json) đã có 10 sprite áo khoác v1 READY. Dùng ID `piece.horse.courier_<mã>` theo bảng bên dưới. Giữ `piece.horse.base` v1 đeo khăn làm mặc định.

Mỗi sprite có hai PNG RGBA 512×512, neo [0.5, 0.875]. Lấy alpha của tint_mask làm trọng số khi nhân RGB với màu chính. Màu phụ đã nằm trong main. Giữ nguyên alpha ảnh chính. Xem [10 mẫu, bản lật ngang ở 64 px và mặt nạ](courier_preview.png). Mỗi mẫu dùng 228.606–285.018 byte, nên chỉ tải mẫu cần dùng.

## Thiết kế đã chốt

Ngựa chibi men sứ ngà, bờm nâu, khóa kéo ngôi sao. **Men đế cùng màu chính của thân áo** trên mọi ghế. Giữ hai viền vàng kim. Không dùng logo, chữ hay tên hãng.

- [Mẫu vàng chuẩn](horse_courier_yellow_base.png) thay ô dưới phải của bảng bốn mẫu. Mũ gập, tay áo, thân dưới và đế vàng. Cổ và ngực xanh đậm, sọc bạc ngang, hai túi viền xanh.
- [Bốn mẫu đầu](horse_courier_concept.png) và [sáu màu bổ sung](horse_courier_colors.png) chỉ tham khảo phần áo. Bỏ qua đế xanh cố định trong hai bảng.

## Bảng màu cho giao diện

Mã và HEX theo yêu cầu đã đóng gói. Dùng cột chính cho cả thân áo và men đế.

| Mã | Tên | Chính | Phụ | Chi tiết |
|---|---|---|---|---|
| teal | Xanh ngọc | #12CDBA | #006B70 | Sọc chữ V bạc |
| green | Xanh lá | #009447 | #00522D | Hai sọc trắng trên vai |
| orange | Cam đỏ | #FF531D | #35343C | Vai than, sọc ngang, túi ngực |
| yellow | Vàng | #FFCE00 | #1427A4 | Theo mẫu vàng chuẩn |
| violet | Tím | #AD58F5 | #63216F | Sọc chữ V bạc |
| pink | Hồng | #FF72B0 | #C41561 | Sọc chữ V bạc |
| red | Đỏ ruby | #DF1538 | #830F2E | Sọc chữ V bạc |
| sky | Xanh biển | #079FF5 | #103883 | Sọc chữ V bạc |
| lime | Xanh chanh | #BAE800 | #607D08 | Sọc chữ V bạc |
| graphite | Đen than | #303139 | #BEC1C7 | Sọc chữ V bạc |

## Đối chiếu khi tích hợp

1. Đọc hai file main và tint_mask cùng phiên bản qua AssetManager. Chỉ dùng asset READY hoặc APPROVED.
2. Thêm mục “Áo khoác” trước trận với lựa chọn “Mặc định”, tên màu, ảnh xem trước và dấu chọn. Vùng chạm tối thiểu 44 px. Áp dụng cho mọi ngựa cơ bản của người chơi. Giữ sprite riêng khi chọn nhân vật.
3. Lưu mã màu tùy chọn theo người chơi, tách khỏi mã ghế. Khi chơi online, máy chủ kiểm tra mã theo danh sách cho phép và đồng bộ qua dữ liệu phòng, trận và kết nối lại. Mã thiếu hoặc lạ dùng mặc định.
4. Tra Asset ID và màu chính qua theme. Nạp qua AssetManager. Nhân RGB vùng mặt nạ với màu chính, giữ alpha gốc. Dùng chung cách tô cho ảnh xem trước và Board3D. Sprite 512×512, neo [0.5, 0.875], lật ngang đồng thời ảnh và mặt nạ. Bóng và chuyển động do code tạo. Nếu tải lỗi, dùng ngựa mặc định rồi đến hình tạm.
5. Theo [kiến trúc frontend](../../docs/ARCHITECTURE.md), giữ màu và họa tiết ghế trên HUD. Đề xuất vẽ vòng kèm huy hiệu ghế dưới chân để phân biệt hai người cùng màu áo. Không tô màu ghế đè lên men đế.

## Kiểm thử

- So 10 lựa chọn ở 64 px, hai hướng đi và cả bốn ghế. Đối chiếu ảnh xem trước với bàn cờ. Mẫu vàng phải có đế vàng, ngực xanh và tay vàng.
- Hai người chọn cùng màu vẫn phân biệt được ghế. Đổi màu một người không làm đổi quân người khác.
- Thử kết nối lại, dữ liệu cũ thiếu mã, mã lạ và lỗi tải mặt nạ. Quân vẫn hiển thị và kỹ năng không đổi.
- Chạy `pnpm assets:validate` khi có asset mới và kiểm tra ngân sách tải cùng số lần vẽ trên điện thoại.
