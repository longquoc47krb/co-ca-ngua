# Prompt cho Codex — icon vật phẩm không trùng nhau (A17)

Vấn đề: 8 Bùa kỹ năng đang dùng chung một icon `scroll` (trong `ui.item_icon_atlas_b`), nên người chơi không phân biệt được. Yêu cầu: **mỗi vật phẩm một icon riêng**.

Đọc `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` (mục `ui.item_icon_atlas_c`). Sản xuất vào `assets/runtime/ui/`, cập nhật `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`.

## `ui.item_icon_atlas_c` (1024×512, lưới 4×2, ô 256×256, ≤ 150 KB)

| Frame | Vật phẩm | Gợi ý hình |
|---|---|---|
| `charm_move` | Bùa Thêm Một Điểm | cuộn bùa có dấu cộng/bước chân +1 |
| `charm_stone` | Bùa Khiên Đá | cuộn bùa có hòn đá tròn che chắn |
| `charm_reroll` | Bùa Tung Lại | cuộn bùa có xúc xắc xoay vòng |
| `charm_push` | Bùa Đẩy Lùi | cuộn bùa có mũi tên bật ngược |
| `charm_root` | Bùa Bẫy Rễ | cuộn bùa có rễ cây quấn |
| `charm_ice` | Bùa Đóng Băng | cuộn bùa có tinh thể băng |
| `charm_reverse` | Bùa Đi Ngược | cuộn bùa có mũi tên quay đầu |
| `charm_swap` | Bùa Đổi Chỗ | cuộn bùa có hai mũi tên hoán đổi |

Yêu cầu:
- Cùng nét, độ dày, kiểu bo tròn với `ui.item_icon_atlas` và `_b`; hình đặc một màu trắng, nền trong suốt.
- Mỗi bùa khác **silhouette** với 7 bùa còn lại (không chỉ khác chi tiết nhỏ); đọc được ở 20px.
- Không trùng/gần giống icon nào đã có (amulet, grass, firecracker, trap, rope, horseshoe, bell, lucky_bag, boot, rope_tie, shackle, padlock, gold_armor, purify, hammer, thick_shield, tsunami, flask). Nếu `rope` và `rope_tie` quá giống nhau, vẽ lại `rope_tie` trong atlas _b cho khác.
- Có thể giữ hình cuộn bùa làm gợi ý nhỏ, nhưng biểu tượng chính ở giữa phải khác nhau.
- Khi xong báo lại để Claude đổi `presentation.icon` của 8 bùa trong `items.json` và thêm atlas vào theme.
