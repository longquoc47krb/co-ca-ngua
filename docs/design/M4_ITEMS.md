# M4 — Vật phẩm (bản đề xuất, chờ Owner duyệt)

Repo chưa có GDD, nên tên, tác dụng và con số dưới đây là đề xuất để chơi thử. Tất cả nằm trong `packages/content/packs/items.json`.

## Cách nhận
- Trên đường đua có 2 hộp, không đặt ở ô xuất quân.
- Đi quân **dừng đúng** ô có hộp thì nhặt được một vật phẩm ngẫu nhiên. Đi ngang qua, bị đẩy lùi hay ra quân không nhặt.
- Mỗi người giữ tối đa 2. Túi đầy thì hộp ở lại.
- Hộp mới xuất hiện sau 16 lượt.
- Dùng nhiều nhất một vật phẩm mỗi lượt, độc lập với kỹ năng.

## Bốn vật phẩm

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
