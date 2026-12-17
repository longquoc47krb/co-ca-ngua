# Style Guide và pipeline v1

Theo ROADMAP.md ở gốc và docs/assets/ASSET_CONTRACT.md. Chỉ sản xuất REQUESTED. WIP tương ứng đang làm. Thư mục study là thử nghiệm trước hợp đồng, không dùng ID, roadmap hay manifest ở đó cho game.

Sân đình chiều ấm, viền gỗ nâu, đồng mật ong, nỉ xanh ngọc, khối bo cạnh và mặt vát rõ khi nhìn từ trên. Biểu tượng ngựa sứ chibi là điểm nhấn. Ánh sáng chính từ trái trên do renderer cấp cho GLB. Màu ghế theo Board3D là #e0453a #3b7de0 #f2b632 #3fae5a. HUD, huy hiệu và VFX dùng RGB trắng và alpha thẳng. Nhân RGB với màu HEX khi vẽ. Không tô toàn bộ ngựa. Mô hình quân cờ còn DRAFT.

Chạy tại thư mục gốc với Python 3.12, Pillow 13, NumPy 2.5, Arial Bold trên Windows và Three.js của workspace.

1. Chạy python assets/source/images.py và node assets/source/models.mjs để tạo candidate.
2. Chạy python assets/source/check_models.py rồi xem preview.png và models.png. Preview GLB là phép chiếu trực giao đơn giản. Kiểm tra logo đủ dấu, huy hiệu ở 16 px, HUD 24 px và icon 48 px.
3. Với phiên bản mới, chỉ sau khi duyệt ảnh, khai báo WIP và tăng version. Chạy python assets/source/package.py để ghi tệp và hash. Script giữ nguyên file đã xuất bản. Hai kích cỡ PWA có role main theo thứ tự 512, 192. Atlas dùng JSON và PNG cùng tên. VFX chạy từ trái sang phải rồi xuống hàng.
4. Chạy pnpm assets:validate trước và sau khi chuyển READY. Chỉ lần sau kiểm tra hash runtime. Không tự chuyển APPROVED hoặc INTEGRATED.

## Quân ngựa mặc áo khoác

Claude Code đọc [hướng dẫn triển khai 10 màu áo](COURIER_HANDOFF.md). [Mẫu vàng mới](horse_courier_yellow_base.png) thay mẫu đế xanh cũ. Men đế cùng màu chính của thân áo, giữ viền vàng kim. Không dùng logo hoặc tên hãng. Hiển thị dấu ghế riêng. Các bản thiết kế áo đang chờ asset runtime.
