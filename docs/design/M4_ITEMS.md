# M4 — Vật phẩm (bản đề xuất, chờ Owner duyệt)

Repo chưa có GDD, nên tên, tác dụng và con số dưới đây là đề xuất để chơi thử. Tất cả nằm trong `packages/content/packs/items.json`.

## Cách nhận
- Trên đường đua có 2 hộp, không đặt ở ô xuất quân. Mỗi đội có tối đa một hộp trong phần vòng của mình (từ ô xuất quân của đội đó tới ô xuất quân của đội kế), cả lúc đầu trận lẫn khi hộp sinh lại.
- Đi quân **dừng đúng** ô có hộp thì nhặt được một vật phẩm ngẫu nhiên. Đi ngang qua, bị đẩy lùi hay ra quân không nhặt.
- Mỗi người giữ tối đa 2. Túi đầy thì hộp ở lại.
- Hộp mới xuất hiện sau 16 lượt.
- Dùng liên tiếp nhiều vật phẩm trong một lượt (chỉ bị giới hạn bởi túi 2 ô và năng lượng), độc lập với kỹ năng.

## Hệ nhóm và độ hiếm (Owner yêu cầu 18/12/2026)

Mỗi vật phẩm có `category` (tấn công, phòng thủ, di chuyển, khống chế, tiện ích, đặc biệt) và `rarity`. Bốc hộp theo trọng số `rarityWeights` trong `items.json`: thường 50, khá 30, hiếm 14, sử thi 5, huyền thoại 1. `ENGINE_VERSION` lên 10.

Phù Kỹ Năng: thường (Thêm Một Điểm, Khiên Đá), khá (Tung Lại, Đẩy Lùi, Bẫy Rễ), hiếm (Đóng Băng, Đi Ngược, Đổi Chỗ). Túi Thần Tài: huyền thoại.

Mười vật phẩm mới dùng các trạng thái của Phase 2 (`docs/design/SKILL_SYSTEM.md`):

| Vật phẩm | Nhóm | Độ hiếm | Tác dụng |
|---|---|---|---|
| Giày Thần Tốc | di chuyển | khá | sau khi tung: cộng 2 vào xúc xắc |
| Dây Trói Chân | khống chế | thường | một quân đối thủ chậm 1 bước mỗi nước, 2 lượt |
| Gông Nặng | khống chế | khá | một quân đối thủ chậm 2 bước mỗi nước, 2 lượt |
| Khóa Miệng | khống chế | hiếm | chủ một quân đối thủ không dùng được kỹ năng lượt kế |
| Áo Giáp Vàng | phòng thủ | hiếm | một quân của bạn miễn nhiễm khống chế 2 vòng |
| Bùa Thanh Tẩy | phòng thủ | khá | xóa hiệu ứng bất lợi trên một quân của bạn |
| Búa Phá Khiên | tấn công | hiếm | xóa khiên và miễn khống chế trên một quân đối thủ |
| Khiên Dày | phòng thủ | sử thi | một quân của bạn không bị đá trong 2 vòng |
| Sóng Thần | tấn công | sử thi | đẩy một quân đối thủ lùi 8 ô |
| Bình Năng Lượng | tiện ích | thường | hồi 30 năng lượng |

Tổng 19 vật phẩm (đề bài tối thiểu 30). Còn thiếu các cơ chế chưa có hook trong engine: kéo, ẩn thân, phản đòn, dịch chuyển tới điểm, đồng hồ cát, gương. Mỗi cái cần thêm một trạng thái hoặc `op` rồi mới thêm vật phẩm.

Icon: `ui.item_icon_atlas_b` gồm 11 frame (A13), chờ Codex; chờ thì dùng biểu tượng chữ dự phòng.

## Tám Phù Kỹ Năng (Owner yêu cầu 18/12/2026)

Mỗi nhân vật có một vật phẩm "Phù" sao chép đúng kỹ năng của họ (cùng thời điểm dùng, mục tiêu, số liệu, hiệu ứng hạt), để người chơi khác dùng được kỹ năng của nhân vật không chọn. Dùng một lần, không bị cooldown, không bị giới hạn một vật phẩm mỗi lượt, độc lập với kỹ năng của chính mình.

Bùa Thêm Một Điểm, Bùa Khiên Đá, Bùa Tung Lại, Bùa Đẩy Lùi, Bùa Bẫy Rễ, Bùa Đóng Băng, Bùa Đi Ngược, Bùa Đổi Chỗ (tên tiếng Việt thuần, "Bùa" + tên kỹ năng) (`item.phu_<kỹ năng>`). Dữ liệu sinh từ `skills.json`: đổi số liệu kỹ năng thì phải đổi cả phù. Không đổi code engine, nhưng nhóm vật phẩm lớn hơn làm đổi kết quả bốc ngẫu nhiên: `ENGINE_VERSION` lên 7. Icon dùng chung một frame `scroll` (`ui.item_icon_atlas_b`, đang yêu cầu Codex), chờ icon thì dùng 📜.

## Bốn vật phẩm đầu

| Vật phẩm | Lúc dùng | Tác dụng |
|---|---|---|
| Bùa Hộ Mệnh | trước khi tung | một quân của mình không bị đá trong 1 vòng |
| Cỏ Non | sau khi tung | cộng 2 vào xúc xắc (không cho thêm lượt) |
| Pháo Tép | trước khi tung | đẩy một quân đối thủ lùi 3 ô |
| Bẫy Chông | trước khi tung | giấu bẫy tại ô một quân của mình đang đứng |

**Bẫy:** đối thủ dừng đúng ô đó thì bị lùi 6 ô (nếu ô đích có quân thì lùi thêm), quân có khiên thì không sao. Bẫy mất sau lần kích hoạt. Chỉ người đặt nhìn thấy; người khác chỉ biết "đã dùng một vật phẩm".

## Ảnh hưởng tới trận
Mô phỏng 200 trận, 4 bot Vừa có kỹ năng:

| | Lượt trung bình, không vật phẩm | Có vật phẩm | Vật phẩm nhặt được mỗi trận |
|---|---|---|---|
| Chuẩn Việt | ~897 | ~969 | ~30 |
| Nhanh | ~568 | ~596 | ~21 |

Với 4 hộp sinh lại sau 6 lượt, trận dài thêm ~18% và có ~75 vật phẩm, nên đã giảm.

## Cần duyệt
1. Tên và tác dụng bốn vật phẩm.
2. Tần suất hộp. Trận vốn đã dài (câu hỏi D4 trong `ROADMAP.md`).
3. Hình: `ui.item_icon_atlas` và `prop.trap` còn `DRAFT`; game đang dùng emoji và chông dựng tạm. Hộp dùng `prop.item_box` của Codex.

## Giới hạn
- Hot-seat dùng chung một màn hình: bẫy và túi của người đang tới lượt hiện cho cả những người ngồi cạnh xem.
- Chưa đo mạnh yếu giữa từng vật phẩm.
- Bot đặt bẫy và dùng vật phẩm theo quy tắc đơn giản.
