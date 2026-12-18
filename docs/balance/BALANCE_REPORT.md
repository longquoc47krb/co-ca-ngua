# Báo cáo cân bằng V2

Số liệu do `packages/engine/test/sim-v2.ts` sinh ra từ **engine thật** (bot cấp "vừa" trừ khi ghi khác), seed cố định, 8 nhân vật chia đều (mỗi cặp hai trận dùng đủ cả 8), ghế xáo đều, người đi đầu do engine bốc. Khoảng tin cậy 95% theo Wilson. Đây là kết quả của **bot**, không phải của người; bot không hiểu chiến thuật sâu nên chỉ dùng làm chỉ báo, không làm bằng chứng cuối cùng.

## 2 người, 1 xúc xắc, không vật phẩm

4000 trận (70s), trung bình 226 lượt/trận, người đi đầu thắng 51.3% (lý tưởng 50.0%). Bẫy đặt/kích hoạt: 11791/2323; khiên dựng/hết: 6683/6501; đóng băng: 4616; đổi chỗ: 1582; đẩy lùi: 9455.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 82.9% | 80.4%–85.1% | 1.17 | 8.5 | 8.5 | 5.8 | 1000 |
| Thạch | 42.7% | 39.7%–45.8% | 1.57 | 6.7 | 5.1 | 5.7 | 1000 |
| Vân | 50.9% | 47.8%–54.0% | 1.49 | 13.9 | 6.1 | 6.6 | 1000 |
| Lôi | 50.2% | 47.1%–53.3% | 1.50 | 9.5 | 6.0 | 6.6 | 1000 |
| Mộc | 41.5% | 38.5%–44.6% | 1.58 | 11.8 | 5.4 | 6.5 | 1000 |
| Băng | 41.1% | 38.1%–44.2% | 1.59 | 4.6 | 5.9 | 6.6 | 1000 |
| Thủy | 54.6% | 51.5%–57.7% | 1.45 | 4.7 | 8.4 | 6.2 | 1000 |
| Hỏa | 36.1% | 33.2%–39.1% | 1.64 | 1.6 | 5.1 | 6.7 | 1000 |

## 3 người, 1 xúc xắc, không vật phẩm

3000 trận (138s), trung bình 550 lượt/trận, người đi đầu thắng 33.5% (lý tưởng 33.3%). Bẫy đặt/kích hoạt: 28052/6104; khiên dựng/hết: 16282/15886; đóng băng: 11861; đổi chỗ: 5572; đẩy lùi: 19856.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 70.3% | 67.6%–72.9% | 1.36 | 14.8 | 22.7 | 14.9 | 1125 |
| Thạch | 33.4% | 30.7%–36.2% | 1.99 | 14.5 | 13.7 | 14.6 | 1125 |
| Vân | 30.8% | 28.1%–33.5% | 2.01 | 21.6 | 16.6 | 17.8 | 1125 |
| Lôi | 29.2% | 26.6%–31.9% | 2.05 | 17.6 | 15.9 | 17.8 | 1125 |
| Mộc | 20.6% | 18.4%–23.1% | 2.25 | 24.9 | 14.9 | 17.6 | 1125 |
| Băng | 25.1% | 22.6%–27.7% | 2.14 | 10.5 | 15.9 | 18.2 | 1125 |
| Thủy | 33.8% | 31.1%–36.6% | 1.98 | 8.6 | 21.6 | 16.8 | 1125 |
| Hỏa | 23.6% | 21.2%–26.1% | 2.21 | 5.0 | 14.0 | 17.6 | 1125 |

## 4 người, 1 xúc xắc, không vật phẩm

10000 trận (2332s), trung bình 1145 lượt/trận, người đi đầu thắng 25.2% (lý tưởng 25.0%). Bẫy đặt/kích hoạt: 213638/51022; khiên dựng/hết: 124794/122604; đóng băng: 87508; đổi chỗ: 51351; đẩy lùi: 143857.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 66.4% | 65.1%–67.7% | 1.47 | 23.7 | 45.6 | 29.4 | 5000 |
| Thạch | 26.9% | 25.7%–28.1% | 2.42 | 25.0 | 28.3 | 29.8 | 5000 |
| Vân | 21.5% | 20.3%–22.6% | 2.52 | 32.3 | 34.3 | 36.4 | 5000 |
| Lôi | 18.3% | 17.3%–19.4% | 2.65 | 28.8 | 32.1 | 36.4 | 5000 |
| Mộc | 14.4% | 13.5%–15.4% | 2.83 | 42.7 | 30.7 | 35.7 | 5000 |
| Băng | 17.6% | 16.6%–18.7% | 2.70 | 17.5 | 32.1 | 36.9 | 5000 |
| Thủy | 19.2% | 18.1%–20.3% | 2.60 | 13.8 | 42.8 | 34.8 | 5000 |
| Hỏa | 15.6% | 14.7%–16.7% | 2.81 | 10.3 | 29.2 | 35.9 | 5000 |

## 4 người, 2 xúc xắc, không vật phẩm

3000 trận (332s), trung bình 398 lượt/trận, người đi đầu thắng 25.9% (lý tưởng 25.0%). Bẫy đặt/kích hoạt: 19386/4050; khiên dựng/hết: 13401/12628; đóng băng: 15980; đổi chỗ: 2236; đẩy lùi: 11791.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 52.3% | 49.7%–54.8% | 1.75 | 8.7 | 11.8 | 7.4 | 1500 |
| Thạch | 22.9% | 20.9%–25.1% | 2.50 | 8.9 | 8.3 | 8.6 | 1500 |
| Vân | 27.6% | 25.4%–29.9% | 2.33 | 12.5 | 9.3 | 10.2 | 1500 |
| Lôi | 16.6% | 14.8%–18.6% | 2.80 | 7.9 | 8.1 | 9.9 | 1500 |
| Mộc | 15.4% | 13.7%–17.3% | 2.82 | 12.9 | 8.2 | 9.9 | 1500 |
| Băng | 21.5% | 19.5%–23.7% | 2.58 | 10.7 | 8.9 | 9.9 | 1500 |
| Thủy | 30.6% | 28.3%–33.0% | 2.27 | 5.8 | 12.7 | 8.9 | 1500 |
| Hỏa | 13.1% | 11.5%–14.9% | 2.95 | 1.5 | 7.7 | 10.2 | 1500 |

## 2 người, bot dễ

2000 trận (68s), trung bình 215 lượt/trận, người đi đầu thắng 51.7% (lý tưởng 50.0%). Bẫy đặt/kích hoạt: 4642/797; khiên dựng/hết: 2716/2633; đóng băng: 2126; đổi chỗ: 600; đẩy lùi: 3738.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 74.8% | 70.8%–78.4% | 1.25 | 6.3 | 6.4 | 4.6 | 500 |
| Thạch | 47.0% | 42.7%–51.4% | 1.53 | 5.4 | 4.2 | 4.2 | 500 |
| Vân | 50.2% | 45.8%–54.6% | 1.50 | 9.4 | 4.9 | 5.0 | 500 |
| Lôi | 48.6% | 44.2%–53.0% | 1.51 | 7.5 | 4.7 | 5.4 | 500 |
| Mộc | 46.8% | 42.5%–51.2% | 1.53 | 9.3 | 4.5 | 5.0 | 500 |
| Băng | 46.0% | 41.7%–50.4% | 1.54 | 4.3 | 4.6 | 4.9 | 500 |
| Thủy | 43.2% | 38.9%–47.6% | 1.57 | 2.5 | 5.4 | 4.8 | 500 |
| Hỏa | 43.4% | 39.1%–47.8% | 1.57 | 1.2 | 4.2 | 5.1 | 500 |

## 2 người, bot khó

2000 trận (211s), trung bình 212 lượt/trận, người đi đầu thắng 52.3% (lý tưởng 50.0%). Bẫy đặt/kích hoạt: 5407/1026; khiên dựng/hết: 2834/2740; đóng băng: 2582; đổi chỗ: 637; đẩy lùi: 4382.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 82.8% | 79.2%–85.9% | 1.17 | 7.5 | 6.7 | 4.7 | 500 |
| Thạch | 43.2% | 38.9%–47.6% | 1.57 | 5.7 | 3.9 | 4.2 | 500 |
| Vân | 48.0% | 43.7%–52.4% | 1.52 | 13.4 | 4.5 | 5.0 | 500 |
| Lôi | 54.2% | 49.8%–58.5% | 1.46 | 8.8 | 4.8 | 5.2 | 500 |
| Mộc | 41.6% | 37.4%–46.0% | 1.58 | 10.8 | 4.1 | 5.0 | 500 |
| Băng | 42.8% | 38.5%–47.2% | 1.57 | 5.2 | 4.5 | 4.7 | 500 |
| Thủy | 54.2% | 49.8%–58.5% | 1.46 | 4.2 | 6.6 | 4.7 | 500 |
| Hỏa | 33.2% | 29.2%–37.4% | 1.67 | 1.3 | 3.7 | 5.2 | 500 |

## 2 người, Phong hồi chiêu 5 (đề xuất V2.1)

4000 trận (199s), trung bình 227 lượt/trận, người đi đầu thắng 51.6% (lý tưởng 50.0%). Bẫy đặt/kích hoạt: 11891/2351; khiên dựng/hết: 6783/6604; đóng băng: 4603; đổi chỗ: 1605; đẩy lùi: 9488.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 78.9% | 76.3%–81.3% | 1.21 | 7.1 | 8.0 | 5.9 | 1000 |
| Thạch | 43.1% | 40.1%–46.2% | 1.57 | 6.8 | 5.2 | 5.7 | 1000 |
| Vân | 51.1% | 48.0%–54.2% | 1.49 | 13.9 | 6.1 | 6.5 | 1000 |
| Lôi | 51.4% | 48.3%–54.5% | 1.49 | 9.5 | 6.0 | 6.6 | 1000 |
| Mộc | 42.0% | 39.0%–45.1% | 1.58 | 11.9 | 5.4 | 6.4 | 1000 |
| Băng | 41.9% | 38.9%–45.0% | 1.58 | 4.6 | 5.9 | 6.5 | 1000 |
| Thủy | 55.4% | 52.3%–58.5% | 1.45 | 4.8 | 8.4 | 6.1 | 1000 |
| Hỏa | 36.2% | 33.3%–39.2% | 1.64 | 1.6 | 5.2 | 6.7 | 1000 |

## 4 người, Phong hồi chiêu 5 (đề xuất V2.1)

3000 trận (622s), trung bình 1155 lượt/trận, người đi đầu thắng 25.9% (lý tưởng 25.0%). Bẫy đặt/kích hoạt: 64075/15575; khiên dựng/hết: 38199/37526; đóng băng: 26466; đổi chỗ: 15538; đẩy lùi: 43785.

| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |
|---|---:|---|---:|---:|---:|---:|---:|
| Phong | 52.6% | 50.1%–55.1% | 1.72 | 19.2 | 43.9 | 31.8 | 1500 |
| Thạch | 28.3% | 26.0%–30.6% | 2.41 | 25.5 | 28.8 | 29.8 | 1500 |
| Vân | 24.5% | 22.4%–26.7% | 2.44 | 32.3 | 35.2 | 36.2 | 1500 |
| Lôi | 21.3% | 19.3%–23.5% | 2.57 | 29.2 | 33.2 | 36.6 | 1500 |
| Mộc | 15.3% | 13.6%–17.2% | 2.83 | 42.7 | 30.9 | 35.4 | 1500 |
| Băng | 20.6% | 18.6%–22.7% | 2.67 | 17.6 | 32.7 | 37.3 | 1500 |
| Thủy | 19.7% | 17.8%–21.8% | 2.59 | 13.9 | 43.3 | 35.0 | 1500 |
| Hỏa | 17.7% | 15.8%–19.7% | 2.77 | 10.4 | 29.6 | 35.5 | 1500 |

## Ma trận đối đầu (4 người, 1 xúc xắc)

Ô = tỉ lệ hàng **thắng** khi cùng trận với cột và cột không thắng (đếm theo từng cặp cùng bàn; ≈ 0,25–0,33 là hòa).

| | Phong | Thạch | Vân | Lôi | Mộc | Băng | Thủy | Hỏa |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Phong | – | 79% | 84% | 86% | 88% | 87% | 87% | 89% |
| Thạch | 21% | – | 57% | 61% | 67% | 62% | 62% | 61% |
| Vân | 16% | 43% | – | 57% | 62% | 55% | 54% | 58% |
| Lôi | 14% | 39% | 43% | – | 57% | 52% | 49% | 55% |
| Mộc | 12% | 33% | 38% | 43% | – | 45% | 40% | 46% |
| Băng | 13% | 38% | 45% | 48% | 55% | – | 46% | 55% |
| Thủy | 13% | 38% | 46% | 51% | 60% | 54% | – | 57% |
| Hỏa | 11% | 39% | 42% | 45% | 54% | 45% | 43% | – |

## V1 so với V2 (đấu 1–1, 150 trận/cặp, bot vừa, 1 xúc xắc)

V1 là luật trước cập nhật (hồi chiêu cũ, tốn 20 năng lượng). V2 đo **trước** khi hạ ngưỡng bot của Hỏa nên Hỏa ở đây bị bot gần như không dùng.

```
V1
== chuan-viet (150 trận/cặp, bot vừa)
c01 Phong  trung bình 61.0% | gặp người không kỹ năng 70.7%
c02 Thạch  trung bình 45.0% | gặp người không kỹ năng 53.3%
c03 Vân    trung bình 44.2% | gặp người không kỹ năng 48.0%
c04 Lôi    trung bình 46.8% | gặp người không kỹ năng 58.7%
c05 Mộc    trung bình 49.0% | gặp người không kỹ năng 60.0%
c06 Băng   trung bình 42.8% | gặp người không kỹ năng 49.3%
c07 Thủy   trung bình 65.7% | gặp người không kỹ năng 74.7%
c08 Hỏa    trung bình 46.5% | gặp người không kỹ năng 56.0%

V2
== chuan-viet (150 trận/cặp, bot vừa)
c01 Phong  trung bình 82.4% | gặp người không kỹ năng 89.3%
c02 Thạch  trung bình 43.7% | gặp người không kỹ năng 55.3%
c03 Vân    trung bình 49.6% | gặp người không kỹ năng 64.0%
c04 Lôi    trung bình 49.1% | gặp người không kỹ năng 62.7%
c05 Mộc    trung bình 39.3% | gặp người không kỹ năng 57.3%
c06 Băng   trung bình 41.2% | gặp người không kỹ năng 48.7%
c07 Thủy   trung bình 52.5% | gặp người không kỹ năng 61.3%
c08 Hỏa    trung bình 35.8% | gặp người không kỹ năng 48.0%
```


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
