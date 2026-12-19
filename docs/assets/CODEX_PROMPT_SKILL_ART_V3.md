# Prompt cho Codex — icon 8 kỹ năng nhân vật mới (A20)

Chủ dự án báo: kỹ năng nhân vật **chưa có icon đúng**. Sau Character Rework V3.0, mỗi nhân vật dùng một kỹ năng **mới** (ID bên dưới), nhưng `ui.skill_art` v1 (A19) chỉ có hình của 8 kỹ năng **cũ** nên game đang mượn hình cũ (`presentation.art` trỏ về `thuc_ngua`, `khien_men`, ...), không khớp công dụng. Cần 8 hình mới **cùng phong cách bộ vật phẩm A18 và kỹ năng A19** (`assets/source/A18/ITEM_ART_STYLE.md`): ánh sáng viền, nền tối, một chủ thể lớn, màu đầy đủ (không tô bằng code), huy hiệu tròn có viền nguyên tố để khác vật phẩm, nguyên bản.

## 8 kỹ năng cần vẽ (ID tệp = ID kỹ năng bỏ tiền tố `skill.`)

| Tệp | Tên | Nhân vật, màu | Ý hình | Công dụng (để vẽ đúng ý) |
|---|---|---|---|---|
| `wind_stride` | Phong Hành | Phong, xanh ngọc #7fd6c2 | chân/giày vải có luồng gió cuốn, hai vệt gió bước thêm | tiến thêm 1 hoặc 2 ô sau nước đi |
| `stone_retribution` | Phản Chấn | Thạch, vàng đồng #a89279 | khiên đá tròn, sóng chấn động bật ra từ mặt khiên | khiên chặn hiệu ứng xấu, phản chấn đẩy kẻ tấn công lùi 2 ô |
| `dual_fate` | Song Mệnh | Vân, trắng-xám #cfd8ea | hai xúc xắc quấn mây, một viên sáng hơn | tung hai xúc xắc, chọn một kết quả |
| `chain_lightning` | Lôi Điện Liên Hoàn | Lôi, vàng-tím #b58cf0 | tia sét tách nhánh nối ba điểm | sét đánh một quân, lan sang tối đa 2 quân |
| `root_zone` | Vùng Cấm | Mộc, xanh lá #6fbf5a | vòng rễ cây trồi lên từ đất, ba ô cùng bị bao | vùng rễ 3 ô kéo lùi quân đi vào |
| `frost_mark` | Hàn Ấn | Băng, xanh băng #6fc4f2 | dấu ấn tinh thể băng hình hoa tuyết, kèm vệt chậm | đánh dấu quân địch, nước đi đầu giảm 2 ô |
| `water_phantom` | Thủy Ảnh | Thủy, xanh lam #3b7fd0 | bóng ngựa bằng nước tách đôi, giọt nước bắn | bảo vệ một quân; bị đá thì dịch lùi thay vì về chuồng |
| `flame_dragon_rush` | Hỏa Long Xung Kích | Hỏa, cam đỏ #f0663a | đầu rồng lửa lao thẳng, đuôi lửa | hóa rồng lao tới đá một quân trong tầm |

## Bàn giao

- Nâng `ui.skill_art` lên **v2**: giữ nguyên 8 tệp cũ (còn dùng cho Bùa/kỹ năng cũ), **thêm** 8 tệp mới ở `128/` và `256/` (WebP, nền trong suốt ngoài huy hiệu), cùng quy ước tên với v1. Cập nhật `docs/assets/ASSET_MANIFEST.json`.
- Nhận diện được ở 32/48/64 px; khác hẳn icon vật phẩm; không chữ, số, watermark; có contact sheet, Before/After, bổ sung `ITEM_ART_STYLE.md` mục A20.
- `pnpm assets:validate` trước khi chuyển `READY`. Claude sẽ đổi `presentation.art` của 8 kỹ năng sang tên mới khi manifest ghi `READY`.
