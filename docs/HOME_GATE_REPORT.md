# Cổng chuồng — báo cáo mô phỏng (2026-12-21)

Lệnh: `cd packages/engine && npx tsx test/sim-gate.ts 400`. Bot mức Vừa, có vật phẩm và nhân vật, cùng seed cho hai phương án, 400 trận mỗi cấu hình.

| Chế độ | Lượt trung bình (không cổng → có cổng) | Cổng mở ở lượt riêng thứ | Lượt tung bị cổng giữ lại |
|---|---|---|---|
| Cổ điển, 2 người | 191 → 187 (−2%) | 41 | 0,9% |
| Cổ điển, 4 người | 915 → 963 (+5%) | 118 | 0,8% |
| Tốc chiến, 2 người | 65 → 73 (+13%) | 33 | 5,1% |
| Tốc chiến, 4 người | 193 → 240 (+24%) | 54 | 1,1% |

"Lượt riêng thứ" lấy lượt toàn trận chia cho số người. "Bị giữ lại": tỉ lệ lượt tung có nước vào chuồng lẽ ra đi được nhưng cổng còn khóa.

> Số liệu đo trước khi gộp `origin/main` (engine v25–26 đã bỏ "giai đoạn cuối", thêm lượt khi ra 1-6). Luật hiện tại là v27, chưa chạy lại đủ; đừng dùng các con số này để cân bằng.

## Đọc kết quả
- Cổ điển gần như không đổi, đúng như dự đoán: luật đúng số vốn đã buộc dừng ở ô trước cổng.
- **Tốc chiến dài thêm 13–24%.** Đây là thay đổi lớn nhất, ngược với tinh thần "tốc chiến". Muốn tắt: bỏ `homeGate` của `nhanh` trong `packages/content/packs/rulesets.json`.
- Tỉ lệ thắng theo nhân vật: mỗi ô chỉ khoảng 100–200 trận, sai số cỡ ±7–10 điểm. Chênh lớn nhất là c02 ở Tốc chiến 2 người (51,5% → 38,6%), cần chạy nhiều trận hơn trước khi kết luận. Chưa buff hay nerf nhân vật nào.
- Chưa tách riêng ảnh hưởng của từng kỹ năng, vật phẩm di chuyển.

## Số liệu gốc
```
# chuan-viet, 2 người (400 trận)
lượt trung bình: 191 → 187 (-1.9%) · chưa xong: 0 → 0
cổng mở ở lượt riêng thứ 41.1 · lượt tung bị cổng giữ lại: 0.89%
thắng % (không cổng → có cổng): c01 46.0→49.0, c02 43.6→45.5, c03 48.5→52.5, c04 51.0→44.0, c05 52.0→48.0, c06 49.0→49.0, c07 45.0→44.0, c08 65.0→68.0

# chuan-viet, 4 người (400 trận)
lượt trung bình: 915 → 963 (5.3%) · chưa xong: 0 → 0
cổng mở ở lượt riêng thứ 117.8 · lượt tung bị cổng giữ lại: 0.75%
thắng % (không cổng → có cổng): c01 29.0→33.5, c02 25.7→26.2, c03 27.8→26.8, c04 18.8→21.3, c05 23.1→19.1, c06 13.6→17.6, c07 20.9→18.9, c08 41.2→36.7

# nhanh, 2 người (400 trận)
lượt trung bình: 65 → 73 (12.6%) · chưa xong: 0 → 0
cổng mở ở lượt riêng thứ 32.9 · lượt tung bị cổng giữ lại: 5.10%
thắng % (không cổng → có cổng): c01 57.0→52.0, c02 51.5→38.6, c03 47.5→52.5, c04 47.0→52.0, c05 44.0→46.0, c06 49.0→55.0, c07 47.0→48.0, c08 57.0→56.0

# nhanh, 4 người (400 trận)
lượt trung bình: 193 → 240 (24.3%) · chưa xong: 0 → 0
cổng mở ở lượt riêng thứ 53.5 · lượt tung bị cổng giữ lại: 1.10%
thắng % (không cổng → có cổng): c01 26.5→33.0, c02 23.8→24.3, c03 23.7→23.7, c04 24.3→20.8, c05 21.6→22.6, c06 24.1→23.6, c07 25.9→22.4, c08 30.2→29.6

```
