
## Phân tích và đề xuất

> Lưu ý phương pháp: mọi số liệu dùng bot (không phải người chơi thật) và **Hỏa hồi chiêu 6**. Chủ dự án đã hạ Hỏa xuống 4 sau khi chạy mô phỏng; tác động của mức 4 **chưa được đo**.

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
