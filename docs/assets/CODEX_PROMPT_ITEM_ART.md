# Prompt cho Codex — thiết kế lại toàn bộ icon vật phẩm theo phong cách MOBA Fantasy (A18)

Yêu cầu của Chủ dự án: làm lại bộ icon vật phẩm theo phong cách lấy cảm hứng từ hệ thống trang bị của MOBA (không sao chép icon hay tài sản của Riot Games). Claude Code **không** tạo asset chính thức (xem `CLAUDE.md`); việc này giao cho Codex. Đây là thay đổi **định dạng**: icon hiện nay là hình trắng đặc làm mask (code tô màu); bộ mới là **icon màu đầy đủ**, nên cần `ASSET_CONTRACT.md` mục 5 (đã bổ sung) và Claude sẽ cập nhật code hiển thị khi asset READY.

## Phạm vi (19 vật phẩm, giữ nguyên ID, tên, công dụng, độ hiếm)

| ID | Tên | Độ hiếm | Nhóm | Gợi ý hình |
|---|---|---|---|---|
| `item.tui_than_tai` | Túi Thần Tài | legendary | may mắn | túi vải gấm vàng căng tròn, xúc xắc và đồng xu vàng trào ra, ánh sáng thần bí |
| `item.phu_thuc_ngua` | Bùa Thêm Một Điểm | common | cơ động | bùa giấy cuộn có dấu +1 bằng chữ rune, luồng gió xanh ngọc nhẹ |
| `item.phu_khien_men` | Bùa Khiên Đá | common | phòng thủ | bùa có khiên đá tròn khắc rune, viền đồng |
| `item.phu_gieo_lai` | Bùa Tung Lại | uncommon | may mắn | bùa có xúc xắc vàng xoay vòng quanh, ánh sáng nhẹ |
| `item.phu_hat_lui` | Bùa Đẩy Lùi | uncommon | cơ động | bùa có sóng xung kích hất ngược, tông xanh trắng |
| `item.phu_re_cuon` | Bùa Bẫy Rễ | uncommon | khống chế | bùa quấn rễ cây xanh lá, mầm phát sáng |
| `item.phu_dong_bang` | Bùa Đóng Băng | rare | khống chế | bùa kẹp tinh thể băng xanh lam, hơi lạnh |
| `item.phu_song_nguoc` | Bùa Đi Ngược | rare | ma thuật | bùa có mũi tên rune xoáy ngược, năng lượng xanh lam |
| `item.phu_ao_lua` | Bùa Đổi Chỗ | rare | ma thuật | bùa có hai mũi tên hoán đổi, ảo ảnh hai lớp xanh lam |
| `item.giay_than_toc` | Giày Thần Tốc | uncommon | cơ động | đôi giày da có cánh nhỏ, vệt gió xanh ngọc |
| `item.day_troi_chan` | Dây Trói Chân | common | khống chế | sợi dây thừng thắt nút, vòng trói, tông nâu tím |
| `item.gong_nang` | Gông Nặng | uncommon | khống chế | vòng gông sắt nặng có xích, ánh tím |
| `item.khoa_mieng` | Khóa Miệng | rare | khống chế | ổ khóa sắt khắc rune tím, xích |
| `item.ao_giap_vang` | Áo Giáp Vàng | rare | phòng thủ | giáp ngực vàng kim chạm khắc, viền sáng |
| `item.bua_thanh_tay` | Bùa Thanh Tẩy | uncommon | hỗ trợ | bùa với ngọn lửa/ánh sáng xanh lá, giọt thanh tẩy |
| `item.bua_pha_khien` | Búa Phá Khiên | rare | tấn công | búa chiến đập vỡ tấm khiên, tia lửa cam đỏ |
| `item.khien_day` | Khiên Dày | epic | phòng thủ | khiên lớn kim loại dày khắc rune tím, ánh năng lượng |
| `item.song_than` | Sóng Thần | epic | tấn công | con sóng lớn cuộn đỉnh trắng, xanh thẫm, rune tím |
| `item.binh_nang_luong` | Bình Năng Lượng | common | hỗ trợ | bình thủy tinh chứa chất lỏng xanh lam phát sáng |

Không thêm vật phẩm mới. Game **không có** độ hiếm "Mythic" nên không thiết kế cấp này.

## Phong cách

Stylized Fantasy kết hợp digital painting bán hiện thực: silhouette rõ, ánh sáng điện ảnh, tương phản cao, rim light, ambient occlusion, emissive glow, contact shadow; chất liệu kim loại, đá quý, pha lê, gỗ, năng lượng ma thuật. Góc 3/4 hoặc góc động phù hợp từng vật. Tránh emoji, flat icon, vector đơn giản, đồ chơi nhựa. Nền tối gradient, ánh sáng ma thuật nhẹ. Không chữ, số, watermark, logo. Chủ thể chiếm 75–85% khung, 1:1, dễ nhận ở 32/48/64 px. Màu theo nhóm (tấn công đỏ-cam-vàng; phòng thủ vàng kim-đồng-bạc-đá; cơ động xanh ngọc-trắng; khống chế xanh băng-tím; hỗ trợ xanh lá-vàng sáng; ma thuật tím-xanh lam; may mắn vàng kim) nhưng ưu tiên bản chất vật phẩm.

## Độ hiếm (đã có trong game)

common: hình khối đơn giản, ít hiệu ứng · uncommon: thêm chi tiết, ánh sáng nhẹ · rare: năng lượng xanh lam, chất liệu cao cấp · epic: năng lượng tím, rune · legendary: vàng kim, thiết kế độc đáo, năng lượng mạnh.

## Biến thể (dùng chung hình chủ thể)

1. **Icon** (Inventory, Tooltip): master 1024², game 256², tối ưu 128².
2. **Board item**: cùng chủ thể, **nền trong suốt thật** (không viền trắng, không nền caro), dùng trên bàn cờ.
3. **Active / Pickup effect**: hiệu ứng khi dùng và khi nhặt (có thể dùng chung theo nhóm màu).
4. **Trạng thái**: selected, disabled, cooldown — được phép do code vẽ (viền, làm xám); chỉ cần icon nền để làm việc đó.

## Bàn giao

- `assets/runtime/ui/item_art/` : PNG hoặc WebP theo pipeline hiện tại, mỗi vật phẩm một tệp `<id không tiền tố item.>.png` ở 256² và 128², cộng atlas JSON nếu muốn gộp; ghi vào `docs/assets/ASSET_MANIFEST.json` (`ui.item_art`).
- Sao lưu icon cũ (`ui.item_icon_atlas*`) trước khi thay; **không xóa** để rollback.
- Contact sheet toàn bộ icon, bảng Before/After, Art Style Guide ngắn (`docs/assets/ITEM_ART_STYLE.md`), báo cáo các asset đã thay.
- Chạy `pnpm assets:validate`. Khi xong báo Claude để ghép vào Inventory, Tooltip, bàn cờ.

Yêu cầu kiểm thử: nhận diện được ở 32/48/64 px trong giao diện thật (túi 4 ô cỡ ~64 px), hai icon không có silhouette trùng nhau.
