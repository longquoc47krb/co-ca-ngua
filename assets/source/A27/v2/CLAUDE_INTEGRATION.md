# Claude Code — Ghép Combo & Special Announcer A27 v2

Hãy trực tiếp triển khai phần hiển thị Announcer nhiều lớp trong dự án cờ cá ngựa hiện tại. Mục tiêu là khớp hình duyệt trong assets/source/A27/v2/preview.png, giữ chữ động, giọng nữ và SFX riêng. Làm đến khi chạy được và báo kết quả kiểm thử. Không thay đổi gameplay, Combo Tracker, item, skill, luật tính chuỗi, đồng bộ mạng hoặc quyền sở hữu file theo AGENTS.md.

## Đọc trước khi sửa

- AGENTS.md, docs/assets/ASSET_CONTRACT.md, docs/assets/CODEX_PROMPT_ANNOUNCER.md và docs/assets/ASSET_MANIFEST.json.
- packages/content/packs/announcer.json là nguồn chính xác của event ID, tiêu đề mặc định, priority, durationMs, animation, shake, particle, confetti. Giữ nguyên các điều kiện trong engine.
- Xem apps/web/src/announcer/Announcer.tsx, manager.ts, particles.ts, queue.ts, DebugPanel.tsx, apps/web/src/styles.css, assets, sound.ts và apps/web/vite-assets.ts.
- Xem assets/source/A27/v2/layers.json cùng combo_contact_sheet.webp, special_contact_sheet.webp, preview.png. So sánh với debug.png, portrait.png, landscape.png chụp từ game hiện tại. Dùng combo/legendary/preview.webp và special/victory/preview.webp để phân biệt hai thiết kế cao nhất.

## Trạng thái bàn giao

Năm ID ui.announcer_banners, ui.announcer_emblems, vfx.announcer_particles, audio.announcer_voice và audio.announcer_sfx đã là READY version 2. Game đang dùng atlas tương thích ngược cùng giọng nữ và SFX. CSS hiện đang vẽ chữ nghiêng màu sự kiện, huy hiệu 56 px và ẩn huy hiệu ở mobile ngang. Muốn khớp ảnh duyệt phải ghép các lớp riêng và đổi typography.

File layers.json chỉ là dữ liệu dàn trang bên nguồn. Không fetch assets/source từ trình duyệt, không đưa cả thư mục nguồn vào public, không bỏ kiểm tra SHA, không sửa tay manifest do Codex quản lý. Không dùng ảnh preview làm banner vì đã có chữ.

## Đưa lớp rời vào pipeline

1. Kiểm tra request đã tồn tại trước khi đăng ký. Nếu chưa có gói layer runtime, dùng quyền Claude Code để bổ sung request theo contract, có thể chia atlas theo nhóm để mỗi ảnh không quá 2048². Ghi rõ ID, tên frame, budget, anchor, định dạng, nhóm cần tải theo nhu cầu. Gửi lại ID mới cho Codex đóng gói từ lớp WebP đã có nếu quyền ghi runtime và manifest thuộc Codex. Trong thời gian chờ, thực hiện đầy đủ renderer, adapter, typography, fallback và kiểm thử bằng fixture dev từ layers.json. Không tự nhận đã tích hợp production nếu chỉ chạy fixture. Không dùng URL nguồn cho production.
2. Dùng AssetManager và ID trong pack, giữ cache theo version. Tải theo nhu cầu, giới hạn bộ nhớ, tránh giải mã toàn bộ master 1536 px. Không thêm preload cả hai định dạng audio. Khi thiếu gói mới, dùng atlas v2 đang READY, kế tiếp là giao diện CSS/canvas hiện có. Không giữ lượt chờ tải, không hiện chớp trắng, không phát lại khi asset tải xong.
3. Đường dẫn trong layers.json tính từ assets/source/A27/v2/. Mỗi event có bảy lớp PNG master và WebP nửa kích thước. Dùng WebP cho layout thông thường, master cho đóng gói khi cần. Ảnh wingRight đã lật sẵn. Không lật thêm. Các tệp particles.webp trong từng event là trường hạt tĩnh, khác atlas tám preset vfx.announcer_particles và 11 texture rời trong particles/.

## Ghép chính xác

- Hệ tọa độ 1536 × 768, gốc trên trái. Vùng vẽ có tỉ lệ 2:1. Tính s = min(availableWidth/1536, availableHeight/768), căn giữa, xác định ox và oy sau khi trừ safe area. Với rect [x,y,w,h], vẽ ở [ox+x*s, oy+y*s, w*s, h*s]. Không chia đôi rect khi dùng WebP. Áp dụng DPR một lần. size là kích thước tệp gốc. pivot là tỉ lệ nội bộ của rect, dùng làm tâm xoay và scale.
- Duyệt drawOrder từ dưới lên. aura → particles → wingLeft → wingRight → emblem → backplate → gemstone → typography. Dùng blend trong từng lớp, lưu và khôi phục context sau mỗi lần vẽ. Với Canvas 2D dùng lighter cho hai lớp hiệu ứng trên canvas cô lập, source-over cho lớp khác. Cho phép backplate che phần chân biểu tượng. Đừng vẽ thêm ann-plate hoặc ann-emblem cũ khi renderer mới hoạt động.
- Giữ hình đối xứng, đừng ép tỉ lệ khung theo chiều dài chữ. Cho hai cánh bung từ pivot gần tâm, emblem bật nhẹ, gem sáng ngắn, aura tan mềm. Theo animation và durationMs hiện hành. Khi nâng combo chỉ cập nhật cấp và nhấn nhẹ, không chạy lại màn vào đầy đủ, không để animation cũ vẽ đè sự kiện mới. Hủy RAF và bỏ kết quả tải trễ khi đổi key hoặc unmount.
- Chữ lấy từ game theo locale, dùng typography.center, maxWidth và fontSize trong layout. Dùng serif đậm in hoa thẳng, Georgia hoặc font fantasy serif có giấy phép và hỗ trợ tiếng Việt. Gradient dọc theo typography.gradient, viền nâu đen, bóng nhẹ, ánh vàng ngà. Đo chữ và giảm cỡ nếu cần, nhất là DREAM CRUSHER. Tên người chơi và × số lần đá là dòng riêng dưới khung, có nền tối mềm. Giữ nhãn phụ, role=status, aria-live, pointer-events:none và không lặp thông báo đọc màn hình.
- Mobile ngang ưu tiên giảm mật độ hạt, chiều cao và độ rung. Giữ rõ huy hiệu ở renderer mới nếu còn chỗ. Không che quân, bàn cờ hoặc nút tương tác. Reduced Motion chỉ dùng fade, tắt rung, tia chớp và hạt chuyển động. Không nhân đôi hạt canvas và lớp tĩnh ở cường độ tối đa.
- Giữ nguyên manager và sound bus cho giọng nữ, ducking, voiceOn, ưu tiên, ngắt giọng, SFX và fallback OGG/MP3. Không phát audio từ component vẽ. listen.mp3 chỉ dùng nghe thử.

## Kiểm thử và báo cáo

Mở Debug Panel bằng ?announcer hoặc F4. Thử cả 15 ID trên desktop 1366×768, dọc 375×812, ngang 844×390, nền sáng/tối. Thử chuỗi 2→4, Legendary và Victory, tên dài, đổi ngôn ngữ, chuyển orientation, Reduced Motion, mạng chậm, gói mới thiếu, atlas thiếu, âm thanh tắt. So sánh khung giữ ổn định với preview trước khi chốt. Kiểm tra stack không vẽ trùng, không phát giọng hai lần và không thay đổi thời lượng lượt. Chạy pnpm assets:validate và typecheck/test liên quan theo scripts hiện có. Báo file đã sửa, ảnh chụp giao diện thật, kết quả mỗi chế độ, phần còn chờ Codex và ID cần đăng ký nếu có.
