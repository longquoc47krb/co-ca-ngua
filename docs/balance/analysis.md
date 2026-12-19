
## Phân tích và đề xuất

> Lưu ý phương pháp: số liệu dùng bot, không phải người chơi thật. Các lần chạy `v2-*` dùng Hỏa hồi chiêu 6; các lần `v22-*` (3000 trận 4 người, 2000 trận 2 người) dùng Hỏa hồi chiêu 4 theo Chủ dự án.

### Kết quả chính

| Nhận định | Số liệu |
|---|---|
| Phong vượt xa mọi nhân vật | 4 người: 66,4% thắng (CI 65,1–67,7); 2 người: 82,9%; bot khó: 82,8%. Ngưỡng nerf của đặc tả là 30%. |
| Mộc, Hỏa, Lôi, Băng, Thủy dưới mức kỳ vọng ở 4 người | Mộc 14,4%, Hỏa 15,6%, Băng 17,6%, Thủy 19,2%, Lôi 18,3% (mức công bằng là 25%). |
| Lợi thế ghế đi đầu ổn | 25,2% ở 4 người. |
| Bot ít dùng Hỏa | 1,3–1,6 lần/trận ở 2 người. |
| Thứ hạng lý thuyết trong đặc tả không khớp bot | Phong được dự kiến yếu nhất nhưng thực tế mạnh nhất. |

### Đề xuất V2.1 (chưa áp dụng, chờ Chủ dự án duyệt)

1. **Phong hồi chiêu 3 → 5**: kéo Phong ở 4 người từ 66,4% xuống 52,6%, nhưng 2 người chỉ giảm 82,9% → 78,9%. Chưa đủ; cần thêm một giới hạn khác (ví dụ ±1 chỉ dùng được khi quân đã ra chuồng, hoặc chỉ cộng không trừ).
2. **Mộc**: tăng `back` 4 → 6 hoặc `lifetimeRounds` 3 → 4 để bẫy bắt được nhiều hơn.
3. **Hỏa**: đo lại với hồi chiêu 4 trước khi chỉnh tiếp; xem xét tầm hoán vị 6 → 8.
4. **Lôi, Băng**: chưa chỉnh số trước khi bot dùng kỹ năng tốt hơn (bot hiện không tính giá trị kiểm soát lâu dài).

### Rủi ro và hạn chế

- Bot cấp "vừa" dùng ngưỡng `ai.min` + mô phỏng một nước, không phải Skill Utility Score đầy đủ; nhân vật cần phối hợp dài hạn (Mộc, Băng) bị đánh giá thấp.
- Mô phỏng chưa đo Skill Success Rate, thời lượng khống chế, chênh lệch tiến độ.
- Chưa có ô an toàn trên bản đồ nên luật miễn nhiễm ô an toàn chưa được thử.
- Không tự động chỉnh theo tỉ lệ thắng; mọi thay đổi V2.1 cần duyệt và chạy lại ≥10.000 trận.
- Lần chạy 4 người có vật phẩm (3000 trận) bị dừng vì quá chậm; báo cáo này **không** có số liệu có vật phẩm.

### Bổ sung sau lần chạy v22 (Hỏa hồi chiêu 4, có chỉ số kỹ năng)

- **Hạ hồi chiêu Hỏa 6 → 4 không cải thiện tỉ lệ thắng**: 4 người 15,6% → 15,1% (CI chồng nhau), 2 người 36,1% → 32,8%. Hỏa vẫn chỉ dùng khoảng 12 lần/trận (4 người). Vấn đề của Hỏa nằm ở giá trị hoán vị với tầm 6, không phải hồi chiêu; xem đề xuất tầm 6 → 8.
- **Phong**: cửa sổ sau khi dùng kỹ năng đá được quân ở 83,8% so với 52,3% ở cửa sổ nền, lợi thế tiến độ +46,8 so với +25,2. Kỹ năng ±1 gần như đảm bảo một nước tốt; đây là nguyên nhân chính của tỉ lệ thắng 65%.
- **Thủy**: đá được quân 80,8% so với 45,1% nền, nhưng chỉ dùng khoảng 14 lần/trận và vẫn chỉ thắng 18,1%: kỹ năng mạnh khi dùng nhưng bot ít có dịp dùng (kích hoạt hậu tung, cần quân địch sát phía sau).
- **Mộc, Băng, Vân, Thạch**: tỉ lệ đá được quân sau khi dùng kỹ năng thấp hơn mức nền (Mộc 32,8% so với 35,5%; Băng 30,5% so với 36,7%) và Δ lợi thế thấp hơn nền. Nghĩa là lúc bot dùng, kỹ năng không giúp hơn chơi bình thường — hoặc vì giá trị của chúng không nằm ở việc đá quân (phòng thủ, kiểm soát), hoặc vì bot dùng chưa đúng lúc. Phép đo này chưa phân biệt được hai khả năng đó.
- **Khống chế**: Băng gây khoảng 34 lượt ngủ/trận (1 lượt/lần dùng); mỗi nhân vật khác chịu 4,4–5,2 lượt ngủ/trận. Không có nhân vật nào chịu khống chế lệch bất thường; miễn nhiễm 2 lượt sau ngủ hoạt động (không có trường hợp khóa liên tục).
- **Bot**: thêm điểm kìm hãm quân dẫn đầu của đối thủ cho Băng giúp Băng 17,6% → 20,0% ở lần thử 1500 trận (CI chồng nhau, chưa kết luận); thử tương tự cho Lôi không cải thiện (18,3% → 16,0%) nên chỉ giữ cho Băng. Kết quả v22 (Băng 18,4%) cho thấy tác động nhỏ, trong sai số.
- **Bùa**: Bùa Rễ Cuốn nay tự tan sau 3 vòng (trước đây không hết hạn) và Bùa Hất Lùi có tầm 8 như kỹ năng gốc. Chưa mô phỏng riêng tác động.
