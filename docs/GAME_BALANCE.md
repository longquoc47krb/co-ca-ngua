# Cân bằng nhân vật — V2

Nguồn thông số tập trung (không hard-code trong logic):
- `packages/content/packs/skills.json`: hồi chiêu, tầm, số ô, thời hạn, `mainTurnOnly`, `energyCost` (đặt 0).
- `packages/content/packs/balance_config.json` → `skills`: `initialCooldown` (2), `safeTileTypes` (rỗng).
- `packages/content/packs/status_effects.json`: `afterEnd` (miễn khống chế sau khi hết ngủ/câm lặng), DR, giới hạn khống chế.

## Bảng V2
| Nhân vật | Kỹ năng | Hồi chiêu cũ → mới | Tóm tắt |
|---|---|---:|---|
| Phong | Điều Khiển Gió | 8 → 3 | Sau khi tung: ±1 cho một viên (kết quả 1–6). Quyền ra quân/thưởng theo mặt gốc |
| Thạch | Khiên Đá | 3 → 4 | Khiên một quân trong 1 vòng, chặn đá/đẩy/đóng băng/đổi chỗ/bẫy; mất khi chặn bẫy; không chồng |
| Vân | Tung Lại | 4 → 4 | Tung lại, bắt buộc nhận; không dùng ở lượt thưởng; không chung lượt với vật phẩm tung lại |
| Lôi | Đẩy Lùi | 6 → 5 | Quân đối thủ cách quân mình ≤ 8 ô lùi 4 ô; không đá/nhặt khi bị đẩy |
| Mộc | Bẫy Rễ | 3 → 3 | Đặt tại ô quân hoặc 1–3 ô sau; lùi 4; tồn tại 5 vòng; 1 bẫy mỗi người; không đặt ở ô xuất quân |
| Băng | Đóng Băng | 4 → 5 | Quân đối thủ đứng yên cả lượt chính kế (kể cả thưởng); không chọn lại cùng quân liên tiếp |
| Thủy | Đi Ngược | 4 → 4 | Đi lùi đúng số vừa tung, đá được và được tung thêm; không dùng ở lượt thưởng |
| Hỏa | Đổi Chỗ | 6 → 4 (Owner yêu cầu giảm, ngoài bảng V2; mô phỏng cho thấy Hỏa yếu nhất) | Tầm đổi 12 → 6 ô; không kích hoạt đá/vật phẩm/bẫy |

## Quy tắc chung đã làm
- **Hồi chiêu** tính theo lượt chính của chủ; lượt thưởng không giảm; khởi đầu 2 lượt chính (dùng được từ lượt thứ ba của mình); hủy chọn không tốn; mỗi lượt chính một kỹ năng.
- **Không phí năng lượng cho kỹ năng** (`energyCost = 0`, theo quyết định của Owner). Thanh năng lượng vẫn còn cho vật phẩm Bình Năng Lượng/HUD.
- **Không cộng dồn kỹ năng cùng nhóm hiệu ứng trong một lượt chính (vật phẩm được dùng lặp lại, chỉ cần đủ năng lượng)**: chỉnh xúc xắc, tung lại, đẩy lùi, khiên, đổi chỗ, khống chế (`turn.used`).
- **Chống khống chế**: hết ngủ/câm lặng thì quân miễn khống chế một lượt chính kế tiếp (`afterEnd`); DR và giới hạn số quân bị khống chế có sẵn được giữ.
- **Di chuyển cưỡng bức** (đẩy, đổi chỗ, bẫy) không kích hoạt đá quân, nhặt vật phẩm, bẫy khác hay thưởng.
- **Bẫy ẩn**: không gửi sang người khác; sự kiện đặt/hết hạn cũng bị che.

## Diễn giải và xung đột với luật hiện tại
1. **Ô an toàn**: 4 ô góc bàn (loại ô `safe`, khai trong bản đồ). Nhiều màu cùng đứng, không ai bị đá; kỹ năng và vật phẩm vẫn tác động; không đặt bẫy hay tường chắn; hộp vật phẩm vẫn xuất hiện được. `safeTileTypes` (miễn nhiễm kỹ năng) vẫn để rỗng. Engine v23.
2. **Hồi chiêu N**: giữ cách tính cũ (dùng lại được ở lượt chính thứ N tiếp theo của mình).
3. **Khiên**: khiên cũ chặn đá bằng cách làm nước đi đó không hợp lệ, nên "mất khi chặn" chỉ áp dụng cho bẫy (chặn đá không có khoảnh khắc "chặn" để tiêu khiên). Cần Owner quyết nếu muốn đổi.
4. **Thủy "tiến hoặc lùi"**: chỉ làm nhánh đi lùi; đi tiến đã là nước đi thường.
5. **Vật phẩm Bùa** (8 bùa mô phỏng kỹ năng) **chưa** đổi theo V2, vì bảng V2 chỉ nói về nhân vật. Cần đề xuất riêng.
6. Chỉ bản Phong dùng quyền ra quân theo mặt gốc; vật phẩm Bùa Thêm Một Điểm vẫn có thể giúp ra quân như trước.

## Chưa làm / hạn chế
- UI: chưa có trạng thái nút kỹ năng đầy đủ (Ready phát sáng, vòng tiến trình hồi chiêu), chưa xem trước vị trí di chuyển, chưa có biểu tượng trạng thái trên đầu quân cho đóng băng/miễn nhiễm. Đã làm: nút ±1 của Phong, chọn ô đặt bẫy của Mộc, hiện số lượt chờ, tooltip/mô tả theo dữ liệu mới.
- Bot dùng cùng cơ chế đánh giá mô phỏng cũ (ngưỡng `ai.min`), chưa phải "Skill Utility Score" đầy đủ. Đã sửa: Phong thử từng cách chỉnh, Mộc chọn ô bẫy theo số quân bám sau, Hỏa hạ ngưỡng từ 20 xuống 5 vì V2 giảm tầm đổi nên ngưỡng cũ khiến bot **không bao giờ** dùng (đo thật: 0 lần/trận).
- Mô phỏng chưa có: Skill Success Rate, Crowd Control Duration, Average Progress Advantage; Shield Block Rate chỉ có số khiên dựng/hết.

## Giai đoạn cuối

**Giai đoạn cuối (Cổ điển, Siêu cấp):** khi quân đầu tiên của bất kỳ ai lên tới ô chuồng số 6, từ đó đến hết trận bỏ luật đúng số: đổ dư vẫn vào chuồng, leo tự do trong chuồng, dừng ở ô trống cao nhất. Áp dụng cho mọi người.

Lưu ý khi theo dõi cân bằng: vì đổ dư được dừng ở ô cao nhất còn trống, thưởng thêm lượt khi lên ô chuồng cao nhất xảy ra thường hơn. Chưa chạy mô phỏng lại sau luật này.
