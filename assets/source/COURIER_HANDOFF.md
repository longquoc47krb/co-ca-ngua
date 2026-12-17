# Bàn giao Claude Code · Quân ngựa mặc áo khoác

Ngày 17/12/2026 · Chỉ thay ngoại hình ngựa cơ bản. Giữ nguyên luật và kỹ năng M3.

## Trạng thái

[Manifest](../../docs/assets/ASSET_MANIFEST.json) đã có `piece.horse.base` v1 READY. Đây là ngựa đeo khăn, mặt nạ chỉ phủ khăn và men đế. [Báo cáo](../../docs/REPORT.md) còn ghi chưa giao. Claude cập nhật mục này khi tích hợp, ghi riêng tình trạng asset và tình trạng chạy trong game.

Áo khoác mới có bản thiết kế. Chưa có sprite áo khoác trong manifest. Giữ ngựa mặc định trong lúc chờ. Không nạp ảnh source vào game hoặc dùng mặt nạ khăn để tô áo.

## Thiết kế đã chốt

Ngựa chibi men sứ ngà, bờm nâu, khóa kéo ngôi sao. **Men đế cùng màu chính của thân áo** trên mọi ghế. Giữ hai viền vàng kim. Không dùng logo, chữ hay tên hãng.

- [Mẫu vàng chuẩn](horse_courier_yellow_base.png) thay ô dưới phải của bảng bốn mẫu. Mũ gập, tay áo, thân dưới và đế vàng. Cổ và ngực xanh đậm, sọc bạc ngang, hai túi viền xanh.
- [Bốn mẫu đầu](horse_courier_concept.png) và [sáu màu bổ sung](horse_courier_colors.png) chỉ tham khảo phần áo. Bỏ qua đế xanh cố định trong hai bảng.

## Bảng màu cho giao diện

Mã lưu và HEX là đề xuất, cần đối chiếu trên sprite thực tế. Dùng cột chính cho cả thân áo và men đế.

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

## Trình tự triển khai đề xuất

1. Claude tạo request theo [hợp đồng](../../docs/assets/ASSET_CONTRACT.md) cho từng kiểu áo và màu phụ cần thiết. Với một `tint_mask` theo v1.1, giữ màu phụ trong ảnh chính, dùng xám sáng trung tính cho màu chính và men đế. Mặt nạ trắng phủ hai vùng đó, chừa viền kim loại, sọc bạc, khóa kéo, mặt và bờm. Giữ nguyên v1. Chỉ bật lựa chọn có asset READY hoặc APPROVED.
2. Thêm mục “Áo khoác” trước trận với lựa chọn “Mặc định”, tên màu, ảnh xem trước và dấu chọn. Vùng chạm tối thiểu 44 px. Áp dụng cho mọi ngựa cơ bản của người chơi. Giữ sprite riêng khi chọn nhân vật.
3. Lưu mã màu tùy chọn theo người chơi, tách khỏi mã ghế. Khi chơi online, máy chủ kiểm tra mã theo danh sách cho phép và đồng bộ qua dữ liệu phòng, trận và kết nối lại. Mã thiếu hoặc lạ dùng mặc định.
4. Tra Asset ID và màu chính qua theme. Nạp qua AssetManager. Nhân RGB vùng mặt nạ với màu chính, giữ alpha gốc. Dùng chung cách tô cho ảnh xem trước và Board3D. Sprite 512×512, neo [0.5, 0.875], lật ngang đồng thời ảnh và mặt nạ. Bóng và chuyển động do code tạo. Nếu tải lỗi, dùng ngựa mặc định rồi đến hình tạm.
5. Theo [kiến trúc frontend](../../docs/ARCHITECTURE.md), giữ màu và họa tiết ghế trên HUD. Đề xuất vẽ vòng kèm huy hiệu ghế dưới chân để phân biệt hai người cùng màu áo. Không tô màu ghế đè lên men đế.

## Kiểm thử

- So 10 lựa chọn ở 64 px, hai hướng đi và cả bốn ghế. Đối chiếu ảnh xem trước với bàn cờ. Mẫu vàng phải có đế vàng, ngực xanh và tay vàng.
- Hai người chọn cùng màu vẫn phân biệt được ghế. Đổi màu một người không làm đổi quân người khác.
- Thử kết nối lại, dữ liệu cũ thiếu mã, mã lạ và lỗi tải mặt nạ. Quân vẫn hiển thị và kỹ năng không đổi.
- Chạy `pnpm assets:validate` khi có asset mới và kiểm tra ngân sách tải cùng số lần vẽ trên điện thoại.
