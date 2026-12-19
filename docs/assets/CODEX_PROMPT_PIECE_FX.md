# Prompt cho Codex — hiệu ứng trên quân ngựa (A22)

Chủ dự án muốn các hiệu ứng trên quân do Codex vẽ, thay bản vẽ bằng code hiện nay (`apps/web/src/three/fx.ts`, `Board3D.ts`). Làm theo `docs/assets/ASSET_CONTRACT.md`, ghi `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`.

## Sáu request (chi tiết trong `ASSET_REQUESTS.json`)

| ID | Dùng cho | Khung | Ngân sách |
|---|---|---|---|
| `vfx.aura_frost` | quân bị Hàn Ấn (Băng) | 4×4 ô 256, 12 fps, lặp | 200 KB |
| `vfx.aura_water` | quân có Thủy Ảnh (Thủy) | 4×4 ô 256, 12 fps, lặp | 200 KB |
| `vfx.chain_bolt` | tia sét nối các quân (Lôi Chấn) | 8 hàng 1024×128, 24 fps, lặp | 200 KB |
| `vfx.trail_fire` | vệt lửa khi Hỏa Long lao tới | 4×2 ô 256, 16 fps | 120 KB |
| `vfx.trail_wind` | vệt gió khi Phong Hành đi thêm | 4×2 ô 256, 16 fps | 120 KB |
| `ui.status_icon_atlas` v2 | huy hiệu `frost_mark`, `water_phantom` | ô 256, trắng | 100 KB |

## Ràng buộc từ game
- Quân ngựa cao khoảng 80 px trên màn hình; hiệu ứng phải đọc được ở cỡ đó và **không che mặt ngựa**.
- Nền bàn cờ sáng (ô màu kem): tránh hiệu ứng trắng thuần, dùng màu đậm có viền.
- Tia sét hiện nay ra gần trắng: cần tím rõ.
- Vệt lửa hiện nay quá to, che quân: cần gọn hơn.
- Quầng duy trì: tâm vòng ở `anchor`, giữa để trống cho quân.
- Atlas trạng thái giữ nguyên tên và hình 6 frame cũ.
- Không chữ, số, watermark; kèm nguồn vào `assets/source/A22/` và một ảnh `preview.png` đặt hiệu ứng cạnh quân ngựa.
