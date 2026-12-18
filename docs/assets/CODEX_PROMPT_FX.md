Bạn là người làm asset cho game Cờ Cá Ngựa. Đọc `AGENTS.md`, `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` và `assets/source/STYLE_GUIDE.md`, rồi làm các request `vfx.fx_*`.

## Hiệu ứng kỹ năng và vật phẩm
Game đã có hiệu ứng tạm vẽ bằng code (hạt và vòng sáng). Mỗi spritesheet bạn giao sẽ thay hiệu ứng tạm cùng tên; chưa giao cái nào thì game vẫn dùng hiệu ứng tạm cái đó, nên giao dần từng cái được.

| Asset ID | Dùng cho | Màu chính | Chuyển động | Thời lượng |
|---|---|---|---|---|
| `vfx.fx_wind` | Thuận Gió | `#7fd6c2` | vệt gió và lá non xoáy quanh quân rồi bay lên | 0.9 giây |
| `vfx.fx_stone` | Giáp Đá | `#b59a7c` | đá từ xung quanh tụ lại, hiện khiên đá rồi tan | 1.0 giây |
| `vfx.fx_cloud` | Mây Đổi | `#e8eefc` | mây trắng cuộn một vòng, sao vàng bắn ra | 1.0 giây |
| `vfx.fx_lightning` | Sấm Giật | `#fff27a` | sét đánh thẳng từ trên xuống, tia tím văng ra | 0.8 giây |
| `vfx.fx_roots` | Rễ Cuốn | `#6fbf5a` | rễ và dây leo mọc lên quấn chân, lá non bay | 1.0 giây |
| `vfx.fx_ice` | Đóng Băng | `#9fe2ff` | tinh thể băng mọc từ đất, bông tuyết rơi | 1.1 giây |
| `vfx.fx_wave` | Sóng Ngược | `#5aa8ff` | sóng nước cuộn ngược quanh quân, giọt nước bắn | 1.1 giây |
| `vfx.fx_fire` | Ảo Lửa | `#ff8a3d` | cột lửa ảo ảnh bùng lên, tàn lửa bay | 1.0 giây |
| `vfx.fx_talisman` | Bùa Hộ Mệnh | `#ffd45a` | lá bùa vàng xoay, khiên sáng hiện ra | 1.0 giây |
| `vfx.fx_grass` | Cỏ Non | `#9be15a` | khóm cỏ non mọc nhanh, lá bay lên | 0.9 giây |
| `vfx.fx_firecracker` | Pháo Tép | `#ff5a4a` | pháo tép nổ liên tiếp, xác pháo đỏ và khói | 0.8 giây |
| `vfx.fx_spikes` | Bẫy Chông | `#d8c39a` | chông tre bật lên từ đất | 0.9 giây |
| `vfx.fx_rope` | Dây Thừng | `#e6c27a` | dây thừng quấn một vòng rồi siết (game tự nối hai quân bằng hạt) | 1.0 giây |
| `vfx.fx_horseshoe` | Móng Sắt | `#aab6c6` | móng ngựa sắt xoay quanh, tia kim loại | 1.0 giây |
| `vfx.fx_bell` | Chuông Ngủ | `#ffe08a` | chuông đồng lắc, vòng âm lan ra, nốt nhạc bay | 1.1 giây |
| `vfx.fx_fortune` | Túi Thần Tài | `#ffc83a` | túi gấm mở, tiền xu vàng rơi | 1.0 giây |
| `vfx.fx_capture` | Đá quân | `#ff6a4a` | cú va chạm: sao vàng và bụi nổ ra | 0.8 giây |
| `vfx.fx_trap` | Sập bẫy | `#d0503a` | bẫy sập: chông và rễ bật lên, cảnh báo đỏ | 0.9 giây |

## Quy cách
- Spritesheet WebP có alpha, 1024x1024, lưới 4x4, 16 khung đọc từ trái sang phải, trên xuống dưới. Tối đa 160 KB.
- `meta`: `frameWidth` 256, `frameHeight` 256, `frames` 16, `fps` = 16 / thời lượng, `loop` false.
- Đường dẫn `vfx/fx_<tên>/v1/`, một file role `main`.
- Hiệu ứng nhìn như billboard đặt tại quân: chân quân ở khoảng (50%, 75%) của khung. Chừa mặt ngựa ở giữa, không phủ kín.
- Vẽ sẵn màu (game không tô lại). Không chữ, không emoji, không sao chép hiệu ứng của game khác.

## Thứ tự làm
1. Tám kỹ năng: `wind`, `stone`, `cloud`, `lightning`, `roots`, `ice`, `wave`, `fire`. Làm `fire` và `ice` trước, lưu ảnh xem trước vào `assets/source/` để duyệt nét.
2. `capture` và `trap`.
3. Tám vật phẩm.

Chạy `pnpm assets:validate` trước và sau khi chuyển `READY`. Không sửa `apps/**`, `packages/**`, `ASSET_REQUESTS.json`.
