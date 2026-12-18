Bạn là người làm asset cho game Cờ Cá Ngựa. Đọc `AGENTS.md`, `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` và `assets/source/STYLE_GUIDE.md`, rồi làm các request dưới đây.

## Tám nhân vật nguyên tố
Chân dung chibi nửa người, cùng một kiểu vẽ và khung hình, hợp với bàn đồng quê tre nứa và ngựa men sứ. Nền trong suốt, webp 256x256, tối đa 40 KB mỗi ảnh. Game cắt tròn và hiện ở khoảng 36 px: mặt to, hình khối rõ, mỗi người một tông màu. Tự thiết kế, không phỏng theo nhân vật có sẵn.

| Asset ID | Tên | Màu | Hình nhận diện | Frame icon |
|---|---|---|---|---|
| `character.c01.portrait` | Phong | `#7fd6c2` | gió: khăn choàng bay, xanh ngọc nhạt | `boost` (Thuận Gió) |
| `character.c02.portrait` | Thạch | `#a89279` | đá: giáp vai bằng đá, nâu xám | `shield` (Giáp Đá) |
| `character.c03.portrait` | Vân | `#cfd8ea` | mây: dải mây quấn vai, trắng | `reroll` (Mây Đổi) |
| `character.c04.portrait` | Lôi | `#b58cf0` | sấm: tia sét, vàng tím | `push` (Sấm Giật) |
| `character.c05.portrait` | Mộc | `#6fbf5a` | cây: dây leo, lá non | `roots` (Rễ Cuốn) |
| `character.c06.portrait` | Băng | `#6fc4f2` | băng: tinh thể băng, lam nhạt | `freeze` (Đóng Băng) |
| `character.c07.portrait` | Thủy | `#3b7fd0` | nước: làn sóng cuộn, xanh biển | `wave` (Sóng Ngược) |
| `character.c08.portrait` | Hỏa | `#f0663a` | lửa: ngọn lửa, đỏ cam | `mirage` (Ảo Lửa) |

## Icon kỹ năng
`ui.skill_icon_atlas` bản v2: lưới 4x2 ô 256x256 với đúng tám frame ở cột cuối. Trắng đặc, nền trong suốt, đọc được ở 20 px, cùng nét với bộ icon tre nứa hiện có.

## Lưu ý
- Làm chân dung `character.c01.portrait` và `character.c05.portrait` trước, lưu ảnh xem trước cả bộ trong `assets/source/` để kiểm tra đồng bộ.
- Không làm `character.*.sprite` (đã hủy): quân trên bàn vẫn là ngựa.
- Bản icon mới đặt trong thư mục `v2`, không sửa file đã phát hành.
- Chạy `pnpm assets:validate` trước và sau khi chuyển `READY`. Không sửa `apps/**`, `packages/**`, `ASSET_REQUESTS.json`.
