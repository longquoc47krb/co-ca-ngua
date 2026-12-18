# Giao Claude Code triển khai UI Cờ Cá Ngựa

Hãy triển khai giao diện responsive cho chín màn hình theo các ảnh dưới đây. Bắt đầu từ UI-01 và UI-02, sau đó tiếp tục đến UI-08. Đọc CLAUDE.md, ROADMAP.md, TASKS.md, docs/ARCHITECTURE.md và hợp đồng asset trước khi sửa. Đối chiếu công việc đang làm trong git, giữ thay đổi của người khác. Đưa các mục dưới đây vào TASKS.md theo quy ước ID của dự án và cập nhật CHANGELOG.md sau kiểm thử.

## Mẫu cần mở

| Luồng | Điện thoại, từ trái sang phải | Máy tính |
|---|---|---|
| Vào game | [Chào, sảnh, tủ đồ](ui_sample_lobby.png) | [Sảnh](ui_desktop_lobby.png) |
| Chuẩn bị | [Nhân vật, offline, phòng chờ](ui_sample_setup.png) | [Phòng chờ](ui_desktop_room.png) |
| Thi đấu | [Trong trận, kết quả, hồ sơ](ui_sample_match.png) | [Trong trận](ui_desktop_match.png) |

Ảnh minh họa định hướng bố cục, màu và thứ tự thao tác. Dùng thành phần tương tác thật. Lấy tên, luật, kỹ năng, số quân, xếp hạng và trạng thái từ dữ liệu game. Giữ Board3D và cả hai bản đồ 48/56 ô. Với sáu màn chưa có mẫu desktop, dùng bố cục hai cột khi đủ chỗ, giới hạn độ rộng nội dung. Ưu tiên giữ nguyên luồng trong App.tsx, store, session, local, playback và giao thức mạng.

## UI-01 · P0 · Nền tảng và yêu cầu asset

- Đọc [hướng dẫn bộ UI](ui_kit/README.md) và [ảnh tổng hợp](ui_kit/preview.png). Bộ này mới là nguồn. Kiểm tra manifest và danh sách request hiện tại. Nếu còn thiếu, Claude đăng ký REQUESTED theo schema. ID gợi ý gồm background.lobby, ui.controls_atlas, ui.navigation_atlas, ui.lobby_art và ui.victory_art. Tách nhóm chiến thắng để tải sau. Dùng ID logo hiện có với yêu cầu nâng version nếu thay logo. Nêu tên frame và kích thước trong từng request. Đề nghị thêm nền ngang nếu cắt nền dọc làm mất cảnh.
- Claude chỉ đọc assets/source. Không sửa assets/** hay manifest, không import thẳng ảnh nguồn hoặc ảnh mẫu vào app. Trong lúc chờ, tiếp tục với CSS và tài nguyên READY/APPROVED. Khi có asset, nối qua theme và AssetManager, có phương án dự phòng khi tải lỗi. Giữ ngân sách tải đầu 3 MB, cả trận 12 MB.
- Trong apps/web/src/styles.css và ui.tsx, tạo biến màu, khoảng cách, nút vàng chính, nút kem phụ, thẻ, tiêu đề xanh, nút icon và modal. Chữ #073F32 trên kem/vàng, #FFF8E6 trên xanh. Có trạng thái nhấn, focus, chờ, vô hiệu hóa. Vùng chạm ít nhất 44×44 CSS px, hỗ trợ bàn phím, nhãn cho icon, giảm chuyển động, vùng an toàn và tiếng Việt đủ dấu. Không dùng emoji hệ thống.

## UI-02 · P0 · Chơi offline

- Sửa screens/LocalSetup.tsx và CSS. Trước đây tại 390×844, bộ chọn nhân vật tràn ngang và nút bắt đầu nằm khoảng y=2189. Đưa bốn ghế lên đầu, mỗi ghế có huy hiệu, người/máy và chân dung. Chạm để mở lựa chọn ghế. Giữ ghế trống, độ khó, nhiều người chung máy và các tùy chọn áo.
- Hiển thị luật, xúc xắc, bật/tắt kỹ năng và vật phẩm dạng hàng gọn. Đưa danh sách giải thích dài vào Hướng dẫn. Giữ tùy chọn kết thúc khi có người thắng đầu tiên. Đặt nút Bắt đầu trận trong thanh đáy luôn thấy, có chỗ cho lỗi và khoảng đệm cuối trang.
- Nghiệm thu ở 360 và 390 px khi bật cả kỹ năng lẫn vật phẩm. Không cuộn ngang, không phải cuộn để tìm nút, không che hàng cuối. Thử một người với ba máy và hai người chuyền máy.

## UI-03 · P1 · Chào và sảnh

- screens/Welcome.tsx giữ tạo khách, chơi offline không cần mạng, khôi phục bằng mã hoặc mật khẩu và xử lý lỗi. Tách rõ Chơi online, Chơi offline và Khôi phục hồ sơ.
- screens/Home.tsx cho Chơi nhanh chạy quickPlay bằng một lần nhấn từ sảnh. Giữ quy trình tạo phòng riêng, gửi áo và thêm ba máy, chặn bấm lặp. Chuyển tùy chỉnh máy vào phần mở rộng. Tạo phòng mở thiết lập, Vào phòng mở nhập mã và danh sách công khai có làm mới. Chơi chung máy vào LocalSetup. Avatar mở hồ sơ, cảnh báo chưa lưu mã vẫn dễ thấy.
- Desktop đặt ngựa và logo trái, hành động phải. Mobile đặt ngựa phía trên và nút chính trong vùng nhìn đầu tiên. Không chừa cột danh sách phòng rỗng. Kiểm tra trạng thái mất mạng, mã sai và phòng đầy.

## UI-04 · P1 · Tủ đồ và nhân vật

- Dùng chung OutfitPicker.tsx, outfit.ts, pieceArt.ts và bộ chọn nhân vật giữa các màn. Hiển thị ngựa mặc định và đủ mười áo qua lưới cuộn, có xem trước, dấu chọn và xác nhận. Giữ màu áo đồng bộ đế, tôn trọng lựa chọn đã bị chiếm và quyền sửa ghế. Hủy không thay lựa chọn.
- Hiển thị tám chân dung từ cấu hình, mô tả riêng kỹ năng đang chọn, giữ Ngẫu nhiên. Tại sảnh, nếu luồng hiện tại chỉ hỗ trợ xem thông tin thì cho xem trước. Chỉ ghi lựa chọn ở nơi game hỗ trợ. Kiểm tra đổi áo, tải lại và vào lại phòng.

## UI-05 · P1 · Phòng chờ

- screens/Room.tsx hiển thị mã mời và chép mã ở đầu, bốn thẻ ghế theo cấu hình phòng, avatar, ngựa, dấu chủ phòng, trạng thái và nút chính theo vai trò. Bố trí luật bên phải trên desktop, thu gọn trên mobile. Tên dài không đẩy nút khỏi màn hình.
- Ghế trống mở lựa chọn mời hoặc thêm máy. Giữ quyền chủ phòng, mời ra, chat, rời phòng, kiểm tra sẵn sàng, hủy và đếm ngược. Thử hai phiên trình duyệt, chủ phòng và khách, cho một khách mất kết nối rồi vào lại.

## UI-06 · P1 · Bàn cờ và điều khiển

- screens/Match.tsx gồm BoardCanvas, PlayerCard và ActionBar. Desktop dùng ba vùng như mẫu. Mobile đặt đối thủ ở trên, người đang điều khiển và nút chính ở dưới. Dành vùng riêng cho bàn. Đo vùng canvas thực sau khi đổi kích thước hoặc xoay máy, giữ trọn bốn góc ở góc nhìn mặc định và kiểm tra tọa độ chạm sau resize.
- Thẻ gọn có avatar, tên, huy hiệu ghế, số quân về đích, lượt hiện tại và đồng hồ. Tránh “Bạn (bạn)”. Mở chi tiết để xem thông tin còn lại. Dùng mô tả hành động thực thay cho “Đang diễn…”. Giữ camera, tốc độ, âm thanh, chat và biểu cảm theo chế độ chơi.
- Thử tung một/hai viên, chọn từng viên hoặc tổng, chọn quân, bỏ lượt, dùng kỹ năng, vật phẩm hai mục tiêu và hủy. Kiểm tra khi máy đi hoặc đang phát hoạt ảnh. Không thay tính hợp lệ của nước đi. Giữ lớp biểu cảm và màu áo.

## UI-07 · P2 · Kết quả và hồ sơ

- Result trong Match.tsx hiển thị theo kết quả thật, có trạng thái thắng/thua, thứ hạng khi có dữ liệu và nút đấu lại hoặc rời trận. Giữ thời hạn bỏ phiếu online. Không tự suy ra thứ hạng chưa xác định.
- screens/Profile.tsx và RecoveryModal.tsx chia Hồ sơ, Lịch sử và Tài khoản. Giữ sửa tên, xác nhận lưu mã, tạo mã mới, cảnh báo vô hiệu mã cũ, mật khẩu dự phòng, thiết bị và đăng xuất. Không ghi mã thật vào ảnh nghiệm thu.

## UI-08 · P0 trước bàn giao · Kiểm thử và báo cáo

1. Cập nhật e2e/local.spec.ts và bổ sung kiểm thử cho các luồng thay đổi. Ưu tiên truy vấn bằng vai trò và nhãn. Chạy pnpm typecheck, pnpm test, pnpm build, pnpm assets:validate và pnpm e2e. Ghi rõ lỗi, bước chưa chạy và lý do.
2. Chụp lại chín màn ở 390×844 và 1366×768. Kiểm tra thêm 360×800, 844×390 và 1920×1080. Đối chiếu mẫu, thử chuột, bàn phím và cảm ứng. Xác nhận không tràn ngang, nút chính dễ thấy, modal cuộn được và bàn không bị che.
3. Báo cáo theo từng mục UI, kèm đường dẫn ảnh, kết quả test, asset còn chờ và điểm khác mẫu. Phân biệt phần đã chạy với dữ liệu thật và phần mới dùng dữ liệu mô phỏng.
