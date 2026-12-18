# Prompt cho Codex — icon vật phẩm mới và icon trạng thái (A13, A14)

Đọc `docs/assets/ASSET_CONTRACT.md` (mục "Icon vật phẩm bổ sung và icon trạng thái"), `docs/assets/ASSET_REQUESTS.json`, rồi sản xuất vào `assets/runtime/ui/`, cập nhật `docs/assets/ASSET_MANIFEST.json`. Chạy `pnpm assets:validate` trước khi chuyển `READY`. Làm tiếp bộ `ui.item_icon_atlas` đã giao: cùng nét, cùng độ dày, cùng kiểu bo tròn.

## A13 — `ui.item_icon_atlas_b` (1024×768, lưới 4×3, ô 256×256, ≤ 180 KB)

| Frame | Dùng cho | Gợi ý hình |
|---|---|---|
| `scroll` | 8 Bùa kỹ năng (dùng chung) | cuộn giấy bùa buộc dây, có dấu ấn tròn |
| `boot` | Giày Thần Tốc | giày vải có cánh gió |
| `rope_tie` | Dây Trói Chân | sợi dây thắt nút quanh một vòng |
| `shackle` | Gông Nặng | vòng gông gỗ hoặc xích có quả nặng |
| `padlock` | Khóa Miệng | ổ khóa bé |
| `gold_armor` | Áo Giáp Vàng | áo giáp ngực có hoa văn trống đồng |
| `purify` | Bùa Thanh Tẩy | cành lá quét, tia sáng nhỏ |
| `hammer` | Búa Phá Khiên | búa gỗ có vết nứt tỏa ra |
| `thick_shield` | Khiên Dày | khiên hai lớp |
| `tsunami` | Sóng Thần | đợt sóng lớn cuộn kiểu Việt |
| `flask` | Bình Năng Lượng | bình hồ lô, có tia sáng |

## A14 — `ui.status_icon_atlas` (768×512, lưới 3×2, ô 256×256, ≤ 120 KB)

| Frame | Dùng cho |
|---|---|
| `shield` | Khiên |
| `sleep` | Ngủ (chữ z, trăng khuyết) |
| `slow` | Chậm (ốc sên hoặc mũi tên cong xuống) |
| `silence` | Câm lặng (miệng bị khóa) |
| `cc_immunity` | Miễn khống chế (khiên có vòng sáng) |
| `energy` | Năng lượng (tia chớp), dùng cho thanh năng lượng |

## Yêu cầu chung

- Hình **đặc một màu trắng** trên nền trong suốt (mask), code tô màu theo ngữ cảnh. Không đổ bóng, không màu khác.
- Đọc được ở 20 px: tránh chi tiết nhỏ hơn 8 px ở cỡ 256.
- Tên frame đúng như bảng (chữ thường, gạch dưới), vì dữ liệu tham chiếu theo tên này.
- Padding ≥ 2 px trong ô. File JSON atlas theo cùng định dạng `ui.item_icon_atlas`.
