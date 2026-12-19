# Prompt cho Codex — bộ cut-in riêng từng nhân vật (A21)

Chủ dự án yêu cầu: **mỗi nhân vật có bộ cut-in tuyệt chiêu riêng** thay vì dùng chung chân dung tĩnh + hiệu ứng vẽ bằng code. Đọc `docs/design/CINEMATIC_SYSTEM.md` (cảnh 1,65 giây: làm tối → nền nguyên tố → chân dung vào từ trái, tên chiêu từ phải → tích năng lượng → va chạm → kết), `assets/source/A18/ITEM_ART_STYLE.md`, `assets/source/A20/` và `assets/runtime/character/cNN_cutin` hiện có. Ghi vào `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`.

Giữ phong cách đã duyệt (chibi men sứ, ánh sáng viền, nền tối, họa tiết dân gian Việt), nguyên bản, không sao chép tài sản của hãng nào. Không chữ, số, watermark trong mọi ảnh: tên chiêu là dữ liệu do giao diện vẽ.

## Mười một request

| ID | Số lượng | Kích thước | Ghi chú |
|---|---|---|---|
| `character.cNN.cutin_pose` | 8 (c01–c08) | 1024×1536 WebP, nền trong suốt, ≤ 240 KB | tư thế tung chiêu riêng, cùng trang phục với `cutin` hiện có |
| `ui.cutin_bg_atlas` | 1 | 2048×2048 WebP + JSON, lưới 2×4, ô 1024×512, ≤ 600 KB | nền theo nguyên tố, frame `c01`…`c08`; chừa vùng giữa-phải cho chữ |
| `ui.cutin_title_atlas` | 1 | 1024×2048 PNG + JSON, lưới 1×8, ô 1024×256, ≤ 120 KB | dải trang trí dưới tên chiêu, trắng một màu |
| `vfx.cutin_impact_atlas` | 1 | 2048×2048 PNG + JSON, lưới 8×8, ô 256, ≤ 400 KB | hàng i = nhân vật c0(i+1), 8 khung 24 fps; trắng một màu |

## Tư thế từng nhân vật (khớp kỹ năng V3)

| ID | Nhân vật | Kỹ năng | Tư thế / hiệu ứng |
|---|---|---|---|
| c01 | Phong | Phong Hành | lao về phía trước bước dài, lụa xanh ngọc cuốn gió; va chạm: luồng xoáy |
| c02 | Thạch | Phản Chấn | dậm chân giương khiên đá, sóng chấn động vàng đồng; va chạm: mảnh đá ghép thành khiên |
| c03 | Vân | Song Mệnh | tung hai viên xúc xắc giữa mây; va chạm: mây tỏa |
| c04 | Lôi | Lôi Điện Liên Hoàn | triệu sét tím tách nhánh nối ba điểm; va chạm: sét đánh + sóng xung kích |
| c05 | Mộc | Vùng Cấm | quỳ gối ấn tay xuống đất, rễ có gai trồi thành vòng; va chạm: rễ vươn lên |
| c06 | Băng | Hàn Ấn | ấn tay để lại dấu bông tuyết băng; va chạm: tinh thể băng nở |
| c07 | Thủy | Thủy Ảnh | xoay người, bóng phân thân bằng nước; va chạm: nước bắn + vệt dòng ngược |
| c08 | Hỏa | Hỏa Long Xung Kích | đầu rồng lửa gầm sau lưng lao tới; va chạm: cột lửa và rồng lửa |

## Ràng buộc bố cục (giao diện)
- Chân dung vào **từ trái**, chữ tên chiêu ở **giữa-phải**: mặt và tay tung chiêu nằm nửa trên-trái; không đặt chi tiết quan trọng ở vùng x 0.4–0.95, y 0.25–0.75 của nền.
- Phải đọc tốt ở màn dọc 390×664 (chân dung cao ~240 px) và ngang 900×640.
- Vẫn giữ nguyên `character.cNN.cutin` và `ui.cutin_frame` (dùng cho băng giới thiệu nhỏ và làm dự phòng).

## Claude làm gì sau khi giao
Ghép vào `CinematicOverlay` (nền từ atlas, tư thế từ `cutin_pose`, dải tên từ title atlas, va chạm từ impact atlas), giữ hạt vẽ bằng code làm dự phòng khi thiếu tệp, đo kích thước tải (ngân sách 12 MB cả trận) và tải lười từng nhân vật khi vào trận.
