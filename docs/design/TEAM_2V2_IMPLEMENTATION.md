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

## Phase 3 — Target Resolver, kỹ năng/vật phẩm, AI đội

**Target Resolver** (`packages/engine/src/targeting.ts`): lớp `SELF / ALLY / ENEMY / ALL_ALLIES / ALL_ENEMIES / BOARD`; `relationOf`, `mateOf`, `seatsIn`, `piecesIn`, `classesOf(def)` (suy ra từ `target` và `effects`, hoặc khai báo `targetClass` trong dữ liệu), `isHostile`, `targetsAllowed`. Dùng chung cho:
- engine: `rivalSeats` và `hittable` của kỹ năng đi qua resolver; `applySkill`/`applyItem` gọi thêm `targetsAllowed` (server không tin mục tiêu máy khách gửi: quân đồng đội hoặc quân mình làm đích của chiêu gây hại bị từ chối ngay cả khi lọt qua danh sách lựa chọn);
- AI: `mateOf` cho điểm đội; giao diện chọn mục tiêu (Phase 5) lấy `classesOf` để chọn biểu tượng khiên/tâm ngắm.

Phân loại hiện tại (8 kỹ năng + toàn bộ vật phẩm): SELF 53, ENEMY 19, SELF+ENEMY 4 (Thủy, Hoán Ngọc, Áo Lửa…), SELF+ALL_ENEMIES 3 (Lôi, Địa Chấn, Băng Vực), SELF+BOARD 3 (Cấm Địa, Rễ Cuốn), SELF+ALLY 1 (Bình Năng Lượng, hỗ trợ đồng đội có chủ đích). Không có chiêu diện rộng nào có lớp ALLY.

**Kiểm thử không gây hại đồng đội** (`target-fuzz.test.ts`): 24 trận 2v2 ngẫu nhiên, mỗi bước 60% thử một lựa chọn kỹ năng/vật phẩm bất kỳ (mọi mục tiêu hợp lệ mà engine đưa ra) của cả 8 nhân vật; sau mỗi hành động kiểm tra: không debuff, ngủ, đẩy, hoán đổi, cướp/phá vật phẩm, rút năng lượng, sét lan, đá quân đồng đội. Không phát hiện vi phạm (code cũ vốn đã lọc bằng `allied`; resolver gom lại và thêm lớp chặn thứ hai).

**AI đội** (`bot.ts`, `TEAM_W`): (1) phạt đứng vào tầm hạ cánh 1–6 ô trước quân đồng đội, (2) giảm nguy cơ bị đá của quân đồng đội, (3) thưởng lớn khi hoàn thành 4/4 (tiến độ 8/8), (4) vẫn chỉ nhắm đối thủ, hỗ trợ đồng đội bằng Bình Năng Lượng cho người ít năng lượng nhất. Mô phỏng (`test/sim-team-ai.ts`, 300 trận mỗi dòng, đổi bên): AI đội thắng 48,0% (1 xúc xắc) và 51,0% (2 xúc xắc), sai số ±5,7 → **chưa đo được lợi thế**; tỉ lệ lượt đi bị đồng đội chặn ô hạ cánh gần như không đổi (6,82% so với 6,85%; 2,83% so với 2,64%). Kết luận trung thực: các hệ số AI đội an toàn, không làm yếu bot, nhưng chưa chứng minh có ích; cần chỉnh/đo tiếp ở Phase 6 trước khi dựa vào.

## Phase 4 — Lobby và multiplayer

- **Thẻ hình thức** `PlayModeCards`: 1v1 Đấu đơn, 4 người Đấu tự do, 2v2 Đấu đồng đội — trong màn Tạo phòng và trong cài đặt phòng (chủ phòng). Đổi sang 2v2 ép phòng 4 ghế.
- **Phòng chờ 2v2**: hai thẻ đội Thiên Long (A1, A2 = ghế 0, 2) và Hỏa Phượng (B1, B2 = ghế 1, 3); thứ tự lượt A1→B1→A2→B2 trùng thứ tự ghế. Mỗi ô có nhãn A1/A2/B1/B2, huy hiệu đội, "Đội của bạn", đếm 2/2.
- **Chọn/đổi đội**: ngồi vào ghế trống của đội mong muốn (`room:seat`), nút "Đổi đội" (hoán ghế `s` với `s^1`) và "Đổi vị trí" (với đồng đội, `s+2`) qua `room:swap`. Chủ phòng đổi chỗ bất kỳ ai; người thường chỉ đổi ghế mình với máy hoặc ghế trống. Ai bị đổi phải Sẵn sàng lại; máy tự đổi tên theo ghế mới.
- **Ghép đội tự động**: `room:shuffle` (chủ phòng, xáo người và máy). **AI lấp chỗ trống**: `room:fillBots`.
- **Bắt đầu**: `teamLayoutProblem` (engine) yêu cầu mỗi đội đúng 2 người (người hoặc máy); server từ chối nếu thiếu. Đổi chỗ/xáo/điền máy bị khóa khi phòng không ở sảnh (trận đã bắt đầu hoặc đang kiểm tra sẵn sàng).
- **Server có thẩm quyền**: đội luôn suy ra từ ghế (`teamIdOf`); máy khách không gửi `teamId`. Màu cá nhân, đội, ghế, Sẵn sàng đều nằm trong `room:state` và `match:started`. Rớt mạng giữa trận giữ ghế/đội, máy giữ chỗ (đã có sẵn, thêm test).
- Test: `apps/server/test/team-lobby.test.ts` (8 ca: chọn đội, quyền đổi chỗ, sẵn sàng lại, xáo, điền máy, điều kiện bắt đầu, khóa khi vào trận, reconnect). Đã xem trên trình duyệt ở 1366×768 và 390×844.
- **Chưa làm** (cần máy thật/nhiều client): thử chạy 2 trình duyệt thật cùng phòng; ping chiến thuật chỉ gửi đồng đội (Phase 5); mời bạn vào đúng đội (hiện mời bằng mã/link rồi họ tự ngồi).

## Asset
Yêu cầu gửi Codex: `docs/assets/ASSET_REQUESTS.json` (14 mục, trạng thái REQUESTED), hợp đồng: `docs/assets/TEAM_ASSET_CONTRACT.json`.

## Quyết định thiết kế
- Phase 2: người 4/4 bị bỏ lượt thay vì điều khiển quân đồng đội (theo đặc tả MVP); đội chỉ còn 1 người chơi thì đội đó đi ít lượt hơn. Mô phỏng chưa cho thấy mất cân bằng.
- Màu cá nhân là dữ liệu hiển thị, ngoài engine → không đổi `ENGINE_VERSION`, không ảnh hưởng 1v1/FFA.
- Server không cấm trùng màu (đặc tả cho phép); trùng thì cảnh báo và bắt buộc có ký hiệu cá nhân.

## Còn tồn tại
- AI Cần Dò Mạch/Máy Dò Bẫy đọc `state.traps` (thông tin ẩn của đối thủ) để quyết định có dùng hay không; trái với yêu cầu "không dùng thông tin ẩn". Cần bỏ trong lần chỉnh AI tới (ảnh hưởng cả FFA, nên chưa đổi lúc này).
- AI đội chưa có lợi thế đo được (xem Phase 3).
- Giao diện chọn mục tiêu (khiên/tâm ngắm/cấm) và ping: Phase 5.
