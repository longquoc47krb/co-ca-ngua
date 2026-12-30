# 2v2: báo cáo cân bằng (Phase 6)

Ngày đo: 2026-12-29. Công cụ: `packages/engine/test/sim-team-balance.ts` (engine thật, bot `medium` chơi cả bốn ghế, 400 trận mỗi cấu hình, seed 1..400; kết quả thô ở `team-balance-results.json`). **Không có chỉnh cân bằng nào được áp dụng**: tài liệu này chỉ đo và đề xuất. Sai số 95% của mỗi tỉ lệ ở bảng là ±4,9 điểm phần trăm (400 trận).

## 1. Đội, vị trí và độ dài trận

| Cấu hình | Đội A (ghế 0,2) | Đội B (ghế 1,3) | Đội đi trước thắng | Vòng TB (dài nhất) | Đội có người 4/4 đầu tiên thắng | Lượt bị đồng đội chặn ô | Đá quân/trận | Kẹt |
|---|---|---|---|---|---|---|---|---|
| Cổ điển 1 xúc xắc | 48,3% | 51,8% | 48,5% | 88,7 (141) | 60,5% | 6,9% | 35,7 | 0 |
| Cổ điển 2 xúc xắc | 51,5% | 48,5% | 46,8% | 50,9 (76) | 70,8% | 2,6% | 17,4 | 0 |
| Tốc chiến 1 xúc xắc | 52,8% | 47,3% | 44,0% | 24,7 (51) | (thắng ngay khi lên bậc 6) | 8,4% | 14,4 | 0 |
| Tốc chiến 2 xúc xắc | 51,0% | 49,0% | 52,3% | 11,0 (25) | (như trên) | 3,3% | 5,2 | 0 |
| Siêu cấp 1 xúc xắc | 51,5% | 48,5% | 50,3% | 123,3 (232) | 60,0% | 7,3% | 60,7 | 0 |
| Siêu cấp 2 xúc xắc | 49,3% | 50,8% | 51,0% | 56,4 (84) | 64,0% | 3,1% | 22,2 | 0 |
| Tốc chiến + vật phẩm + nhân vật | 51,3% | 48,8% | 50,5% | 31,2 (102) | (như trên) | 8,5% | 20,7 | 0 |

Kết luận:
- **Không có chênh lệch đội/ghế có ý nghĩa thống kê**: mọi tỉ lệ nằm trong ±4,9 của 50%. Giá trị thấp nhất là đội đi trước ở Tốc chiến 1 xúc xắc (44,0%, cách 50% là 1,2 lần sai số): đáng theo dõi nhưng chưa phải bằng chứng; cần ≥1500 trận mới kết luận được. Không đề xuất đổi luật mở đầu.
- Không trận nào kẹt trong 2800 trận; trận dài nhất 232 vòng (Siêu cấp 1 xúc xắc).
- **Đội có người về đủ 4/4 đầu tiên thắng 60–71%** ở các chế độ cổ điển/siêu cấp. Đây là hệ quả tự nhiên (người đó thôi cần lượt, đồng đội dồn tiến độ), không phải mất cân bằng giữa hai đội; vì người 4/4 bị bỏ lượt (đúng đặc tả) nên lợi thế này chủ yếu phản ánh đội đang dẫn.
- Quân bị chính đồng đội chặn ô hạ cánh: 2,6–8,5% số lượt đi; ít với 2 xúc xắc. Luật "không dừng chung ô" ít gây khó chịu; AI đội chưa giảm được tỉ lệ này (xem Phase 3).

## 2. Nhân vật (Siêu cấp và Tốc chiến+vật phẩm+nhân vật, 1200 trận, mỗi trận bốn ghế nhận bốn nhân vật khác nhau, chọn ngẫu nhiên từ tám)

Tỉ lệ thắng của đội khi có nhân vật đó (sai số 95% ≈ ±3,9 điểm):

| Nhân vật | Kỹ năng | Số ván | Thắng |
|---|---|---|---|
| Băng | Băng Vực (đóng băng đối thủ gần nhất) | 609 | **61,6%** |
| Vân | Song Mệnh | 639 | 56,2% |
| Hỏa | Hỏa Long | 615 | 48,5% |
| Phong | Phong Hành | 624 | 48,4% |
| Thạch | Địa Chấn | 597 | 47,6% |
| Thủy | Thủy Triều | 558 | 46,8% |
| Lôi | Lôi | 597 | 46,7% |
| Mộc | Rễ Cuốn | 561 | **43,1%** |

- **Băng mạnh rõ rệt (61,6%, lệch 11,6 điểm, hơn gấp ba lần sai số)** và là kỹ năng được dùng nhiều nhất (10 374 lần). **Mộc yếu (43,1%)**, nhất quán với đánh giá cũ về Mộc/Thủy. Vân hơi mạnh (56,2%, vừa qua sai số).
- Cặp đồng đội (28 cặp, 57–123 ván mỗi cặp, sai số ±9–13): nổi bật Băng+Phong 71,4%, Băng+Vân 70,7% (n=84, 99); yếu nhất Phong+Mộc 37,4% (n=123), Lôi+Mộc 36,8% (n=57). Ba trong năm cặp mạnh nhất chứa Băng hoặc Vân, và ba trong năm cặp yếu nhất chứa Mộc: **hiệu ứng cặp đồng đội chủ yếu là hiệu ứng của từng nhân vật**; chưa có cặp nào cho thấy hiệp đồng bất thường vượt tổng hai thành phần (với cỡ mẫu này chưa thể khẳng định).
- Cảnh báo phương pháp: bot `medium` có thể dùng kỹ năng không tối ưu; số liệu phản ánh bot, chưa phải người. Số liệu 1v1/4 người của hai nhân vật này cần so với báo cáo cũ (`docs/design/M3_CHARACTERS.md`) trước khi đổi.

**Đề xuất (chưa áp dụng, chờ Project Owner)**: (a) giảm nhẹ Băng Vực trong 2v2 (ví dụ thêm hồi chiêu 1 lượt hoặc chỉ đóng băng 1 vòng), hoặc (b) tăng Rễ Cuốn. Chỉnh một nhân vật rồi chạy lại `sim-team-balance.ts` với ≥1200 ván mới có kết luận. Không đổi `ENGINE_VERSION` cho tới khi có quyết định.

## 3. Kỹ năng và vật phẩm

- Kỹ năng/trận: 69,1 (Siêu cấp 1 xúc xắc), 22,3 (2 xúc xắc), 19,4 (Tốc chiến). Cả 8 kỹ năng đều được dùng (ít nhất Hỏa Long 2 043 lần, nhiều nhất Băng Vực 10 374).
- Vật phẩm/trận: 94,2 / 43,6 / 23,7. 62 loại khác nhau đều được dùng; ít nhất Giày Thần Tốc (304), nhiều nhất Lưới Đánh Cá (1 614), chênh 5,3 lần, không có vật phẩm "chết".
- **Bình Năng Lượng (vật phẩm duy nhất hợp lệ cho đồng đội)** chỉ dùng 372 lần trong 1200 ván (0,3 lần/ván): bot ít hỗ trợ đồng đội. Cần xem hành vi người chơi thật trước khi mở thêm hỗ trợ đồng đội.
- Chặn tác hại đồng đội do `target-fuzz.test.ts` (Phase 3) kiểm; mô phỏng này không đo lại điều đó.
- 2 lần bot phải rơi về nước đi an toàn vì góc nhìn đã che (trên 2800 trận mô phỏng; cùng hiện tượng với `sim-items`), không ảnh hưởng kết quả.

## 4. Hồi quy và tương thích

- `phase6-regression.test.ts`: 2v2 trên cả hai bản đồ (`san-dinh`, `san-dinh-56`), 1 và 2 xúc xắc, 3 seed mỗi tổ hợp: luôn kết thúc, không bao giờ có hai quân đồng đội chồng ô thường (kiểm sau mỗi hành động, có test chứng minh bộ kiểm phát hiện được chồng), người đã 4/4 không bao giờ được lượt. 1v1, 3 người, 4 người: không đội, không sự kiện đội, kết thúc bình thường.
- `match/test/team.test.ts`: 2v2 qua `MatchController` — trận 4 máy chạy hết; rớt mạng quá hạn thì máy giữ chỗ, không loại, trận vẫn kết thúc; nối lại trước hạn thì online; cả hai đồng đội cùng rớt vẫn kết thúc; meta chỉ mang tên/danh tính đội ở 2v2.
- Bản đồ khác (arena) chỉ là cảnh hiển thị; luật theo `mapId`, nên hai bản đồ ở trên là toàn bộ biến thể luật.
- Chưa thử: hai trình duyệt thật cùng một phòng (cần thao tác tay), mất mạng giữa trận trên mạng thật.

## 5. Chỉnh Băng và Mộc (2026-12-30, theo quyết định của Project Owner)

Thay đổi dữ liệu (`packs/skills.json`), `ENGINE_VERSION` 39 → 40:

| Kỹ năng | Trước | Sau |
|---|---|---|
| Băng Vực (c06) | hồi 3 lượt, tốn 25 năng lượng (cấp 3: 22) | hồi 4 lượt, tốn 30 (cấp 3: 27) |
| Cấm Địa (c05, Mộc) | hồi 4 lượt, tốn 35 năng lượng (cấp 4: 32) | hồi 3 lượt, tốn 30 (cấp 4: 27) |

Đo lại cùng phương pháp (1200 ván có nhân vật, bot medium; dữ liệu `team-balance-results-after-tuning.json`):

| Nhân vật | Trước | Sau |
|---|---|---|
| Băng | 61,6% | **55,0%** |
| Mộc | 43,1% | **49,9%** |
| Vân | 56,2% | 54,9% |
| Thủy | 46,8% | **43,0%** |
| Còn lại | 46,7–48,5% | 47,3–50,4% |

Kết luận: Mộc về mức cân bằng; Băng giảm 6,6 điểm nhưng vẫn cao hơn 50% một chút (sai số ±3,9). **Thủy hiện là nhân vật yếu nhất (43,0%)**; đây chính là quyết định buff Thủy còn treo từ trước. Cặp nổi bật mới: Phong+Vân 62,7%, Vân+Băng 61,6%; yếu nhất Lôi+Mộc 33,3% (n=57, nhiễu), Thủy+Hỏa 35,4%. Chưa chỉnh thêm; chờ quyết định.
