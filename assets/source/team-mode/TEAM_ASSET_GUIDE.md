# Đấu đồng đội • Thiên Long và Hỏa Phượng

Theo TEAM_ASSET_CONTRACT.json v0.1. Gói có 14 ID mới và ui.team_badge_atlas v2. Bản v1 vẫn còn trên đĩa. Bộ nạp dùng docs/assets/ASSET_MANIFEST.json và đường dẫn tương đối từ assets/runtime/. File manifest.json cạnh hướng dẫn này liệt kê cùng 15 mục cùng tọa độ, pivot, lớp và danh sách mẫu phụ. Không cần nạp lại manifest riêng.

## Cách ghép

1. Nạp main và atlas_data theo ID và version. Cắt frames[key] theo x, y, w, h pixel từ góc trên trái. Mặc định pivot [0.5, 0.5], scale 1. Đối với ui.team_banner dùng [0.5, 1] ngay chân cột, dựng cờ ngoài vùng chọn và giới hạn chiều cao hai quân. Chọn pole hoặc cờ đã có cột.
2. Theo thứ tự từ dưới lên, ghép bóng của renderer, teamRing, đế màu cá nhân, lớp ngựa hiện tại, teamEmblem, playerSymbol và trạng thái. Tính chiều rộng vành bằng 1,25 lần đường kính đế. Giữ tâm trùng đế và dùng cùng độ nghiêng. Có normal (không hậu tố), _s, _selected, _active, _completed. Với mục tiêu, đặt biểu tượng phía trên đầu và vành dưới chân. Hiệu ứng selected_pulse dùng thay phiên selected.
3. team_a = azure_dragon, rồng nghiêng có sừng trên khiên. team_b = crimson_phoenix, phượng mào vàng có hai cánh trên hình thoi. Chọn v2 ở 18–30 px, frame _s cho lớp quân, bản đầy đủ cho thẻ lớn. Màu và hình phe luôn cố định. Dùng circle, triangle, square, star theo ghế, kể cả khi trùng màu.
4. Với plate hoặc start, vẽ *_mask bằng cách nhân RGB xám với màu cá nhân và giữ alpha, sau đó chồng *_trim cùng hình chữ nhật 256². Không nhân mask xám hai lần. GLB hiện tại vẫn dùng tint_primary. Áo giáp dùng tintPixels của packages/assets với main và mask 512² của wardrobe cùng anchor [0.5, 0.875]. Không tô mặt, mắt, lông, bờm, huy hiệu và trạng thái. extras/character_tint_mask.png chỉ dành cho outfit_armor. Đồ khác cần mask đi kèm của chính nó. Với các cặp neutral trong extras, tô phần trắng của mask, giữ viền kim loại.
5. Trên bảng điểm và thẻ đội dùng slice theo pixel trái, trên, phải, dưới trong frame, co đồng tỷ lệ trước khi giãn vùng giữa. Avatar có portrait cục bộ [16,16,64,64]. Cắt chiều rộng bar_fill theo số quân hoàn thành chia 8, chồng lên bar_track. VS và +1 là ký hiệu cố định. Mọi tên và điểm do UI vẽ.
6. Chọn băng theo eventId + dấu gạch dưới + teamId, ví dụ team_combo_crimson_phoenix. Đặt tiêu đề giữa vùng x=158..610, y=58..134. 14 frame runtime đã ghép. Nếu cần chuyển động riêng, extras có bộ lớp dùng chung mỗi phe theo thứ tự glow, decor, background, metal, slot, huy hiệu, sweep, particles. Không chồng cả bộ này lên băng đã ghép. Phát hiệu ứng một lần theo mã sự kiện từ audio.team_announcer_sfx, OGG trước và MP3 dự phòng.
7. Hai nền kết quả nằm cùng ID ui.team_victory_bg, chọn main bằng tên bg_<teamId>.webp. Tương phản chữ trắng kiểm tra ở 60% giữa ảnh 16:9. Với bố cục dọc dùng lớp tối phụ nếu cắt khác vùng này. Màn thua dùng nền phe đã giảm sáng và băng team_defeat.

## Nguồn và kiểm tra

Tranh gốc và hai khiên lớn tạo bằng OpenAI ImageGen theo brief riêng. Huy hiệu nhỏ, viền, icon, khung, mask và hạt được dựng bằng đường vector trong pack.cjs. Storyboard dùng ảnh bàn Thảo Nguyên, wardrobe và icon vật phẩm của dự án. Nguồn âm thanh và số đo ở ../A24/team_sfx/. Không dùng asset game ngoài.

previews/01 đến 05 là các bản ghép tĩnh và contact sheet. badges.png so sánh hai nền ở 18, 24, 32, 64 và 108 px. checks.json ghi kiểm tra ảnh sau nén. extras/ chỉ dành cho tác giả và tích hợp sau này, không được game tự tải. Contract giới hạn runtime ở các ID đã đăng ký. Không thay đổi gameplay hay hình học. Chưa đo trong trận thật hoặc trên máy di động. Khi dựng lại bằng pack.cjs, register.cjs và master.py phải đổi thư mục phiên bản để bảo toàn các file đã phát hành.
