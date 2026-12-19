# Cân bằng V23 (sau cấp độ, luật ô, 64 vật phẩm)

Bot "vừa", không vật phẩm, 1 xúc xắc, `packages/engine/test/sim-v2.ts`. Lý tưởng: 2 người 50%, 4 người 25%.

| Nhân vật | 2p trước | 2p sau | 4p trước | 4p sau |
|---|---:|---:|---:|---:|
| Phong | 55.0 | 58.0 | 25.5 | 28.4 |
| Thạch | 43.1 | 42.5 | 22.6 | 26.0 |
| Vân | 78.7 | 66.9 | 53.7 | 34.9 |
| Lôi | 40.7 | 42.7 | 13.0 | 16.4 |
| Mộc | 43.9 | 44.5 | 18.7 | 19.0 |
| Băng | 33.1 | 39.2 | 9.3 | 13.1 |
| Thủy | 45.9 | 46.5 | 26.8 | 28.0 |
| Hỏa | 59.6 | 60.1 | 30.4 | 34.9 |

## Chỉnh (skills.json)
- Vân (Thiên Mệnh): chỉnh ±1 thay vì ±2; hồi chiêu 4→6; năng lượng 30→40. Là nhân vật vượt trội nhất sau luật mới (ô ra quân an toàn + cấp độ).
- Phong: hồi chiêu 4→5. Hỏa: hồi chiêu 6→7, năng lượng 60→70.
- Lôi: năng lượng 50→30, lùi [4,3,3].
- Băng (vòng 2): năng lượng 40→30; chậm 90/60/30% trong tầm 6/12/18 ô (trước 4/8/12, 80/50/20); **Hàn Ấn giờ chậm mọi nước đi của quân dính cho tới hết 2 lượt** (trước đây hết ngay sau nước đi đầu nên thời gian vô tác dụng).

## Còn lại
- Băng vẫn yếu nhất (13.1% ở 4 người, 39.2% ở 2 người; số liệu vòng cuối `v25-*.json`), Hỏa/Vân ~35%, Phong cao ở 2 người. Hồi chiêu/năng lượng ít tác động; cần xem lại kỹ năng cốt lõi của Băng (bot dùng ~21 lần/trận nhưng ít lợi).
- Chưa mô phỏng có vật phẩm; bot bỏ qua 18 op mới.
- Số liệu thô: `v23-*.json` (trước), `v23b..e-*.json` (các vòng chỉnh).
