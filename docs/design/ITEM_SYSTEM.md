# Hệ vật phẩm công bằng (Hybrid Item System)

Phạm vi đã làm: Phase 1–5 trên engine. Chưa làm: tinh chỉnh UI/VFX, AI nâng cao, mô phỏng 10.000 trận, cân bằng số liệu (xem "Chưa làm").
Mọi con số nằm ở `packages/content/packs/item_balance_config.json` (data-driven). Code: `packages/engine/src/items.ts`.

## 1. Ô vật phẩm cố định
- 8 ô, đối xứng giữa 4 ghế (mỗi ghế 2 ô, cùng khoảng cách tới ô xuất quân), chỉ đặt ở ô `normal` (không phải ô xuất quân/an toàn/bẫy). Áp dụng cho cả bàn 4 và bàn 56 ô (`itemTileLayout`, `isSymmetric`).
- Trạng thái ô: `AVAILABLE → CLAIMED → RESPAWNING (2 vòng) → AVAILABLE`.
- Chỉ nhặt khi **dừng đúng ô bằng nước đi xúc xắc**. Đi ngang, bị đẩy/đổi chỗ/dịch chuyển do kỹ năng hay vật phẩm, hoặc bỏ lượt đều không nhặt.
- Tối đa 1 lần nhặt mỗi lượt cá nhân (`turn.pickups`).
- Luật cũ "1 hộp / vùng đội" đã bỏ.

## 2. Chọn 1 trong 3 (draft)
- Nhặt ô → mở `state.draft` với 3 lựa chọn khác nhau, lấy từ RNG riêng `state.loot` (bí mật, không đoán được từ seed xúc xắc).
- Mỗi draft có `id`, chọn đúng một lần; chọn lặp hoặc sai `id` bị từ chối. Trong lúc chờ, mọi hành động khác bị chặn.
- Hết 10 giây: tự lấy lựa chọn đầu; túi đầy thì giữ nguyên túi. Rời trận khi đang chọn: bỏ draft, ô vẫn hồi.
- Chỉ người chọn thấy 3 món; người khác (và sự kiện gửi cho họ) bị che.

## 3. Túi đồ
- 3 ô, tối đa 2 món trùng, tối đa 1 huyền thoại. Món đã chạm giới hạn không được đưa ra.
- Túi đầy: chọn món mới thì phải nêu ô để thay (`replaceSlot`), hoặc bỏ qua (`itemId: null`). Không tự xóa vật phẩm.

## 4. Tiến độ (ProgressScore 0–100)
Trung bình 4 quân: chưa xuất = 0; ra chuồng +0.1 (tính một lần); đang đi 0.1–0.9 theo vị trí; về chuồng đích 0.9–1. Bị đá về chuồng thì giảm.

## 5. Cân bằng
- Xác suất độ hiếm theo hạng (`rarityWeights` rank1..rank4), nội suy cho 2–3 người.
- **Catch-up** 4 mức theo chênh lệch tiến độ so với người dẫn đầu (10/25/45): trượt xác suất sang độ hiếm cao hơn và nâng trọng số nhóm phòng thủ/cơ động.
- **Pity**: 3 lượt không nhặt được → +1 điểm bù (tối đa 5, +10%/điểm); 5 lượt → mở draft bảo đảm Common/Uncommon, cooldown 3 vòng, chỉ khi túi chưa đầy.
- **Đầu trận**: món hiếm giảm một nửa khi tiến độ < 15.
- **Anti-snowball**: người dẫn đầu > 20 điểm bị giảm trọng số Rare (×0.8) và Epic/Legendary (×0.5); món đang cầm giá trị cao làm giảm thêm; thưởng đa dạng nhóm (phạt món trùng nhóm).

## 6. Chống khai thác
- Tiến độ dùng để hỗ trợ = max(tiến độ hiện tại, đỉnh gần đây − 25): cố tình tụt hạng không tăng hỗ trợ.
- RNG vật phẩm tách riêng, che khỏi client và bot.
- Server-authoritative: client chỉ gửi `draft_pick`; trận phát lại được từ seed + hành động (`ENGINE_VERSION` 11).
- Pity có cooldown và trần điểm.

## 7. Chưa làm / ghi chú
- Không có vật phẩm "hỗ trợ xuất quân" riêng; thay bằng ưu tiên nhóm cơ động.
- Anti-snowball không giới hạn năng lượng nhận từ đá quân.
- Vật phẩm phản ứng (`maxReactiveUsesPerOpponentTurn`) chưa có.
- Chưa mô phỏng 10.000 trận nên **chưa kết luận hệ thống cân bằng**; mọi con số là điểm khởi đầu để chỉnh.
- UI hiện chỉ có hộp thoại chọn tối thiểu; cần asset mới (hộp, icon độ hiếm, VFX nhặt/mở/hồi) – xem `ASSET_REQUESTS.json`.
