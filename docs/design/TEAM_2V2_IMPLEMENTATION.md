# TEAM_2V2 — Triển khai (Phase 0–1)

Trạng thái: đang làm. Tài liệu này được cập nhật theo từng phase.

## Phase 0 — Audit

Đã có sẵn (không viết lại):
- `packages/engine/src/teams.ts`: `teamOf(seat)` = ghế chẵn/lẻ, `partnerOf`, `allied`. `RuleConfig.teams`. Đồng đội không đá, không chặn, không trúng kỹ năng/vật phẩm.
- Lobby/phòng đã có `settings.teams` (4 người), thẻ chế độ, kết quả theo đội (`winnerTeam`).
- Màu quân hiện tại: `seatLooks` (content) ghép màu ghế gốc hoặc **áo** (preset duy nhất mỗi phòng) → `SeatLook.color`.

Lệch so với đặc tả (làm ở Phase 2+):
- Người về đích hết (`bodyOf`) đang điều khiển quân đồng đội; đặc tả: bỏ lượt, không chuyển quyền.
- Thắng hiện theo điểm/`winnerTeam`; đặc tả: đội đủ 8/8 quân.
- Chưa có Target Resolver tập trung (ALLY/ENEMY/…), `allied()` rải ở rules/skills/bot.
- Đội chưa có danh tính (`teamId`, màu phe, huy hiệu), chưa có màu quân tùy chọn, chưa có ký hiệu cá nhân.

## Phase 1 — Danh tính đội & màu quân cá nhân

Tách hoàn toàn (không suy luận lẫn nhau): `playerId`, `playerColor`, `playerSymbol`, `seatIndex`, `teamId`, `teamColor`, `teamEmblem`, `teammateId`.
- Dữ liệu đội: `packages/content/packs/teams.json` (azure_dragon, crimson_phoenix).
- Logic thuần: `packages/engine/src/identity.ts` (`buildIdentities`, `teamIdOf`, tiện ích màu: chuẩn hóa HEX, tương phản WCAG, khoảng cách màu ΔE, `colorWarnings`). Màu **không** nằm trong `MatchState`, không vào replay/hash; chỉ là siêu dữ liệu hiển thị.
- Giao thức: `room:color`; `RoomSeat.color`, `MatchMeta.seats[].color`.
- Server: `Lobby.setColor` (chỉ khi phòng ở sảnh, người chơi chưa Sẵn sàng; khóa khi trận bắt đầu; kiểm tra HEX phía server).
- Web: bộ chọn màu trong phòng chờ (preset, color picker, HEX, xem trước, màu yêu thích lưu máy, mặc định, cảnh báo giống/tương phản thấp); `seatLooks` nhận `color` và tô áo + đế.

## Phase 2 — Luật đội và điều kiện thắng

Đã làm (`ENGINE_VERSION` 39; chỉ ảnh hưởng ván có `teams`):
- **Thắng khi đủ 8/8 quân**: một người 4/4 chưa thắng; sự kiện mới `player_completed` (kèm `teamFinished`). Hết giờ: đội có nhiều quân về đích hơn thắng, rồi tới tiến độ, rồi điểm đội (không xét thành tích cá nhân).
- **Người 4/4 bị bỏ qua lượt** (`finishedSeats`), không còn điều khiển quân đồng đội (`bodyOf` đã bỏ), không nhận lượt thưởng/năng lượng/vật phẩm từ đồng đội. Vẫn xem, chat được.
- **Không dừng chung ô với quân đồng đội** (đi, lùi, Đồng Hồ Ngược). Ngoại lệ có chủ đích để không kẹt: ô ra quân của mình (đồng đội đỗ ở đó không chặn được việc ra quân) và ô an toàn (luật hiện có là ô đứng chung). Đi qua quân đồng đội vẫn được (đồng đội không chặn đường, luật cũ). Quân đẩy lùi (`pushTarget`) vốn đã cấm ô có quân.
- Giữ nguyên: đồng đội không bị đá, không trúng kỹ năng/vật phẩm gây hại; `energy_restore` cho đồng đội là vật phẩm có sẵn (chọn người nhận), không phải chuyển tự động.

### Mô phỏng (bot Vừa, 200 trận mỗi dòng, seed cố định; `npx tsx packages/engine/test/sim-team.ts 200`)
| Luật | Đội A | Đội B | Vòng TB (dài nhất) | Đội có người 4/4 đầu tiên thắng | Không kết thúc |
|---|---|---|---|---|---|
| Chuẩn Việt, 1 xúc xắc | 48,0% | 52,0% | 89,9 (133) | 69,5% | 0 |
| Chuẩn Việt, 2 xúc xắc | 52,0% | 48,0% | 50,3 (76) | 66,5% | 0 |

Sai số khoảng ±7 điểm: chưa thấy lợi thế vị trí. Đội có người về đủ trước thắng ~2/3 số trận (đang dẫn là bình thường); việc bỏ lượt người đã xong không tạo bất lợi rõ rệt cho đội đó. Chưa tách theo cặp nhân vật (Phase 6).

## Asset
Yêu cầu gửi Codex: `docs/assets/ASSET_REQUESTS.json` (14 mục, trạng thái REQUESTED), hợp đồng: `docs/assets/TEAM_ASSET_CONTRACT.json`.

## Quyết định thiết kế
- Phase 2: người 4/4 bị bỏ lượt thay vì điều khiển quân đồng đội (theo đặc tả MVP); đội chỉ còn 1 người chơi thì đội đó đi ít lượt hơn. Mô phỏng chưa cho thấy mất cân bằng.
- Màu cá nhân là dữ liệu hiển thị, ngoài engine → không đổi `ENGINE_VERSION`, không ảnh hưởng 1v1/FFA.
- Server không cấm trùng màu (đặc tả cho phép); trùng thì cảnh báo và bắt buộc có ký hiệu cá nhân.

## Còn tồn tại
Xem các phase sau.
