# Tứ Linh · TEAM_ASSET_CONTRACT 0.2

Dùng ui.four_symbols_badges v2 cho danh tính. Hàng đầu trong atlas 512 × 256 lần lượt là thanh_long, bach_ho, chu_tuoc, huyen_vu. Thanh Long chuyển từ xanh lá sang xanh lam, Chu Tước chuyển sang đỏ hồng. Các huy hiệu có màu cố định. Không nhân màu áo hoặc màu đế lên huy hiệu.

## Nối dữ liệu cho Claude

| Danh tính | Khóa art | Họa tiết |
|---|---|---|
| thanh_long | azure_dragon | Khiên pha lê |
| bach_ho | bach_ho | Ba vuốt bạc |
| chu_tuoc | crimson_phoenix | Cánh lửa |
| huyen_vu | huyen_vu | Sóng nước |

Trong packages/content/packs/teams.json, hai trường art của bach_ho và huyen_vu vẫn null khi bàn giao. Đặt chúng theo bảng khi tích hợp. Kiểm tra kiểu dữ liệu và bộ chọn đội của game. Các atlas tra theo art, riêng huy hiệu tròn tra theo danh tính. Không cần đổi tên frame cũ.

Bảy gói nâng lên v2 giữ kích thước frame và pivot. team_rings tăng chiều cao atlas lên 768 để chứa đủ 20 frame. Đọc kích thước từ meta. Vành normal không có hậu tố. Các biến thể dùng _s, _selected, _active, _completed. Cờ neo [0.5,1], phần còn lại [0.5,0.5]. Hạt riêng silver_1..4 và water_1..4, đi cùng glow_<art> và plus_one_<art>. File nền kết quả chọn bằng bg_<art>.webp. Hai nền cũ giữ bố cục, được mã hóa lại cùng hai nền mới để tổng dung lượng dưới 300 KiB.

## Băng lời bình

Atlas chung ui.team_announcer_banners v2 giữ 14 frame cũ và có đủ 14 khóa mới. Ảnh 2048² chỉ chứa tối đa 20 ô 768 × 192 theo chiều ngang cố định. Với mỗi đội mới, năm sự kiện đầu dùng chung một khung cơ bản, thắng và thua có khung riêng. Lời do game vẽ.

Để hiển thị đầy đủ bảy mẫu riêng của mỗi đội mới, chọn ui.team_identity_variants v1 cho bach_ho và huyen_vu khi nạp băng. Dùng cùng tên <event>_<art>, cùng kích thước và pivot. Nếu chưa đổi bộ nạp thì dùng atlas chung. Không cần nạp đồng thời hai atlas cho cùng một băng.

## Nguồn và kiểm tra

OpenAI ImageGen tạo lại màu hai huy hiệu và vẽ hai nền mới. Bạch Hổ và Huyền Vũ dùng lại hai huy hiệu của dự án trong assets/source/four_symbols. Đồ họa vector do build.cjs dựng. preview.png ghép từ WebP runtime ở 86, 48, 24, 18 px. checks.json ghi số frame và tỷ lệ tương phản tối thiểu vùng giữa nền với trắng. release.json ghi SHA-256 và dung lượng. Đây là kiểm tra ngoài game. Không chạy lại build.cjs trên phiên bản đã phát hành.
