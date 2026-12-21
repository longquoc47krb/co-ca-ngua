# Giao Claude đồng bộ giao diện Cờ Cá Ngựa

Hãy triển khai trên giao diện hiện tại, giữ nguyên luật, kết nối, lưu hồ sơ và các thay đổi đang làm của người khác. Dùng ảnh trong ASSET_MANIFEST.json qua bộ nạp hiện có. Giữ nguyên ID và file runtime. Làm lần lượt các phần dưới đây.

## 1. Lấy Nông trại tuổi thơ làm chuẩn

So sánh [Welcome](welcome.png) và [Home](home.png). Khi đăng nhập, chiếu cói đổi thành đĩa nâu phẳng, bảng gỗ biến mất, phần dưới sảnh chìm trong xanh đậm. Giữ cùng một địa điểm khi chuyển màn. Dùng chung lớp cảnh và sân khấu từ Welcome.tsx cho Home.tsx. Càng gần bàn chơi càng giảm chi tiết trang trí.

Trong apps/web/src/styles.css dùng lại biến :root và các lớp nút, panel, modal hiện có. Dùng Nunito với font dự phòng hiện tại. Tiêu đề đậm 24–32 px, nhãn 16 px, chú thích 14 px. Kiểm tra dấu tiếng Việt khi xuống dòng.

| Vai trò | Màu và cách dùng |
|---|---|
| Xanh lá tre | #073f32 cho chữ trên kem và thanh tiêu đề, #0b5744 cho nút đang chọn kèm dấu chọn |
| Kem gạo | #fff8e6 cho thẻ, chữ trên xanh, #e6d09a cho viền và đường chia |
| Vàng nắng | #ffd34d chuyển sang #f5a80f, chữ xanh đậm. Mỗi vùng thao tác có một nút chính |
| Gỗ mật ong | Lấy từ khung sign, chỉ ở bảng chính, mép đế và đầu bảng kết quả |
| Ghế | #e0453a, #3b7de0, #f2b632, #3fae5a đi cùng họa tiết ghế |
| Đội | #7b3fb5 khiên sao và #0f7c8c tim tròn, chỉ cho nhận diện đội |

Dùng bo 16 px cho thẻ, 24 px cho bảng lớn, khoảng cách 12 px, vùng chạm tối thiểu 44 px. Dùng Glyph hoặc Art thay ký tự hệ thống. Tách icon trang trí khỏi tên truy cập. Giữ focus bàn phím và giảm chuyển động theo prefers-reduced-motion.

## 2. Sảnh và luồng vào trận

- Welcome và Home dùng background.welcome_farm, ui.logo và ui.welcome_farm. Giữ lối mòn ở giữa trên máy tính, ngựa bên trái, hành động bên phải. Dùng mat dưới HorseArt có áo đang chọn. Bỏ đĩa nâu khi mat tải xong. Đặt mũi tên sát hai bên ngựa. Chỉ giữ một gà con ở mép chiếu.
- Home dùng sign cho Chơi nhanh nếu vừa khung, giữ dice, create_room, join_room từ ui.lobby_art. Đặt Tạo phòng và Vào phòng ngang hàng. Gom Nhân vật và Hướng dẫn thành hàng tiện ích. Giữ thông báo mất mạng và khôi phục dễ thấy. Tránh kéo dãn khung gỗ theo chiều cao nội dung.
- Điện thoại xếp logo nhỏ, ngựa trên chiếu, nút chính, hai nút phòng rồi tiện ích. Thu nhỏ cảnh trước khi thu nhỏ chữ. Ở 360 × 740 phải thấy nút chơi và nút phòng. Cho cuộn khi có cảnh báo hoặc chữ lớn.
- [LocalSetup](setup.png), [bản dọc](mobile.png) và Room dùng chung RuleSettings trong ui.tsx. Trên màn rộng đặt bốn ghế và luật cạnh nhau trong khối tối đa 920 px, nút bắt đầu ngay dưới khối. Trên mobile giữ một cột và chân trang dính có safe area, chừa padding để cuộn tới dòng cuối.
- Thay lựa chọn chế độ thuần chữ bằng ba nút radio có ảnh 32 px và nhãn. Ánh xạ co-dien → co_dien, toc-chien → toc_chien, sieu-cap → sieu_cap trong ui.mode_icon_atlas. Nhóm hình thức dùng ca_nhan và dong_doi. Giữ modeSettings, trạng thái vô hiệu hóa của khách và select dự phòng. Nếu thiếu ngang, cho nhãn xuống hàng dưới icon.
- Dùng chung TeamBadge ở LocalSetup, Room, thẻ trong trận và Result. Với quy ước hiện tại ghế 0,2 dùng team_a, ghế 1,3 dùng team_b trong ui.team_badge_atlas. Hiển thị 18–22 px kèm tên đội truy cập được. Giữ SeatBadge, ẩn huy hiệu đội ở cá nhân.
- Hồ sơ, khôi phục, hướng dẫn, tủ áo và chọn nhân vật dùng chung modal kem, tiêu đề xanh, nút đóng cùng góc. Trên mobile dùng bảng trượt từ dưới, giữ nút xác nhận trong tầm tay. Mẫu áo được chọn có dấu tích và viền, giữ màu thật của áo. Hướng dẫn minh họa bằng chính icon luật và huy hiệu trong phòng.

## 3. Trận và kết quả

- [Match ở chất lượng thấp](match.png) có dải tối phía trên bàn. Trong three/Board3D.ts kiểm tra camera fit theo kích thước vùng bàn sau resize, căn giữa theo hình chiếu bốn góc, chừa chỗ cho quân và hiệu ứng. Đồng bộ màu xóa canvas với xanh tre hoặc nền background.san_dinh. Giữ đường đi và bốn sân trong khung khi xoay. Tránh thêm cảnh động sau HUD.
- Dùng prop.tile_safe thay ô tạm ở bốn góc. Khi model tải thành công bỏ cả vòng sao gắn vào world. Giữ fallback nếu lỗi. Không chồng hai mặt ô. Phát vfx.fx_energy_drain một lần tại chân quân khi mất năng lượng do Băng, Mộc hoặc Lôi. Dùng metadata 16 khung, 20 fps, anchor [0.5, 0.75]. Không phát lại khi React render hoặc đồng bộ lại trạng thái.
- Match và TurnCard giữ thẻ kem, viền vàng chỉ lượt hiện tại. Dùng ui.hud_atlas và ui.hud_icon_atlas cho HUD, hình vật phẩm đúng đời từ ui.item_art, ui.item_art_v3, ui.item_art_v4. Giảm độ nổi ô đồ trống. Mobile ưu tiên bàn, hành động lượt và xúc xắc, cho nhật ký thu gọn.
- Result.tsx giữ bục ui.victory_art khi chơi cá nhân. 2v2 dùng ui.team_victory theo tỷ lệ 2:1. Tranh ở nửa trái, đặt huy hiệu, tên đội thắng và hai tên người chơi bằng HTML ở nửa phải. Ở màn hẹp cắt vùng trong suốt bên phải và đặt chữ bên dưới. Giữ kết quả chi tiết, bình chọn chơi lại và rời phòng.

## 4. Tích hợp và nghiệm thu

Kiểm tra packages/content/packs/theme.san-dinh.json, types và schema tương ứng trước khi thêm khóa cho năm asset mới. Giữ đường dẫn qua THEME.assets và bộ nạp hiện có. Xem [bản mẫu](preview.png).

Chụp trước và sau ở 1366 × 768, 390 × 844 và 360 × 740. Kiểm tra Welcome → Home → tạo/vào phòng → Match → Result, luồng offline, cả cá nhân và 2v2, chủ phòng và khách. Thử tên dài, cảnh báo mất mạng, tải asset lỗi, chất lượng thấp, xoay ngang và điều hướng bàn phím. Không tràn ngang, che nút hay thay đổi luật. Chạy typecheck, build và kiểm thử liên quan. Báo màn đã kiểm tra, ảnh so sánh và phần còn thiếu.

Ảnh hiện trạng trong thư mục này là ảnh thu nhỏ từ trình duyệt. Home dùng hồ sơ giả lập. Room, Result và các hộp thoại là đề xuất dựa trên mã nguồn, cần kiểm tra trực tiếp khi triển khai.
