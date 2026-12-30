# TEAM_2V2 — Triển khai (Phase 0–7)

Trạng thái: **hoàn thành, chờ Project Owner duyệt** (2026-12-29). Phase 0–7 đã làm; các mục chưa làm hoặc cần quyết định nằm ở cuối tài liệu. Cân bằng: xem `TEAM_2V2_BALANCE.md`.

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

## Phase 5 — Giao diện trận, asset và hoạt ảnh

**Danh tính đội = Tứ Linh** (theo yêu cầu của chủ dự án, thay Thiên Long/Hỏa Phượng): `teams.json` có 4 danh tính `thanh_long` (#38BDF8), `bach_ho` (#E2E8F0), `chu_tuoc` (#FB7185), `huyen_vu` (#818CF8); mặc định ô A = Thanh Long, ô B = Chu Tước. Mỗi đội (đội trưởng) chọn một danh tính trong phòng chờ (`room:teamEmblem`), hai đội không trùng, khóa khi vào trận. Danh tính quyết định tên mặc định, màu viền, huy hiệu. Engine vẫn chỉ biết ô đội 0/1 (`teamOf`), danh tính là dữ liệu hiển thị (`teamIdentityOf`, `teamArtOf`) nên không đổi `ENGINE_VERSION`. Hình rồng/phượng đã giao ánh xạ qua khóa `art` (Thanh Long → `azure_dragon`, Chu Tước → `crimson_phoenix`); Bạch Hổ và Huyền Vũ đã có đủ bộ hình riêng (Codex v2, khóa `art` = `bach_ho`/`huyen_vu`; băng lời bình ưu tiên `ui.team_identity_variants`). Huy hiệu Tứ Linh (`ui.four_symbols_badges`) đã giao và đang dùng.

**Tên đội và đội trưởng**: `room:teamName` (≤16 ký tự, làm sạch, không trùng tên đội kia, khóa khi vào trận). Đội trưởng do server chọn ngẫu nhiên trong số người thật của đội (`Lobby.fixCaptains`; chọn lại khi đội vừa đủ 2 người mà chưa đặt tên/danh tính, khi đội trưởng rời đội, hoặc khi xáo đội) và có thể nhường cho đồng đội người thật (`room:captain`); chỉ đội trưởng đổi tên và danh tính đội, server từ chối người khác (`NOT_CAPTAIN`). Tên đi vào `MatchMeta.teamNames/teamEmblems`.

**Sẵn sàng**: ở 2v2 chủ phòng chỉ bắt đầu khi mọi người thật đã Sẵn sàng (`NOT_READY`), không còn kiểm tra sẵn sàng đá người.

**Giao diện trong trận** (`apps/web/src/team/`, `Match.tsx`):
- `Scoreboard`: tấm bảng hai đội trên bàn (`side_<art>`, `vs`, thanh `bar_track`/`bar_fill_<art>` cắt theo n/8, đánh dấu lượt `turn_marker`, "HOÀN THÀNH" khi 8/8, hiệu ứng +1 `plus_one_<art>` khi có quân về đích). Số quân đếm từ vị trí quân bằng đúng tiêu chí của engine.
- Thẻ người chơi gom theo đội (`TeamGroup`: huy hiệu, tên, n/8), mỗi thẻ có nhãn Bạn/Đồng đội/Đối thủ, khung avatar đội (`frame_<art>`), huy hiệu hoàn thành/mất kết nối, ký hiệu và màu cá nhân.
- Bàn 3D (`Board3D`, `opts.teams`): vòng đội dưới chân (`ring_<art>_s`, rộng 1.25× đế), huy hiệu đội và ký hiệu người chơi nhuộm màu cá nhân trên quân, cờ đội (`banner_<art>`, gốc ở chân) cắm ngoài rìa chuồng, lấy tọa độ từ bản đồ nên mọi map dùng được. Thiếu asset thì bỏ lớp đó, quân vẫn nhận ra bằng đế màu.
- Chỉ báo mục tiêu (`setTargetMarks`): đồng đội = khiên, đối thủ = tâm ngắm, quân đang rê vào mà không hợp lệ = dấu cấm, quân đã chọn = sáng nhịp. Danh sách hợp lệ lấy từ `targetsOf` (engine đã lọc).
- Lời bình đội (`TeamAnnounceTracker` trong engine, hàm thuần, có test; lớp phủ `TeamAnnouncer`): 7 sự kiện, chỉ phát khi điều kiện thật xảy ra: quân đầu tiên của đội về đích, đá quân đang rình đồng đội (1–6×số xúc xắc ô phía sau), hai người trong đội cùng đá quân trong một vòng, 4/4 của một người, đội đạt 7/8, thắng/thua. Không thêm phần thưởng hay combo mới. Hoạt ảnh: vào mờ, nảy quá đà, vệt sáng quét, huy hiệu đập nhịp, hạt bung, giữ, mờ ra; tôn trọng giảm chuyển động (`data-motion=reduce`) và đồ họa thấp (`data-gfx=low`). Âm thanh `audio.team_announcer_sfx`. Sự kiện của đội đối thủ chỉ báo khi họ đạt 7/8.
- Tin nhắn chiến thuật/ping (`ping:send`, sáu loại): server kiểm tra phòng 2v2 đang chơi, người chơi thật, giới hạn 2,5 giây/lần, chỉ gửi cho đồng đội thật và dội lại người gửi, không bao giờ cho đối thủ hay khán giả; tự hết hạn sau 4 giây; không ảnh hưởng luật. Chỉ hiện nút khi chơi online và đồng đội là người thật.
- Màn kết quả: nền `ui.team_victory_bg` theo đội thắng.

**Kiểm thử**: `team-announce.test.ts` (5), `identity.test.ts` (+danh tính, tên, đội trưởng), `team-lobby.test.ts` (+tên/đội trưởng, sẵn sàng, ping, danh tính). Đã xem bằng trình duyệt ở 1366×768 và 390×844.

**Hạn chế đã biết**: ping chưa chỉ vào quân cụ thể trên bàn (chỉ hiện thông báo kèm biểu tượng); hạt `crystal_*`/`ember_*` của `vfx.team_particles` chưa dùng (băng lời bình dùng hạt CSS); trạng thái `_active/_selected/_completed` của vòng đội chưa đổi theo thao tác; 

## Phase 6 — Mô phỏng, cân bằng, hồi quy

Báo cáo đầy đủ: `docs/design/TEAM_2V2_BALANCE.md` (dữ liệu thô `team-balance-results.json`, script `packages/engine/test/sim-team-balance.ts`). Tóm tắt: 2800 trận (7 cấu hình × 400) không kẹt; tỉ lệ đội A/B và đội đi trước đều trong ±4,9 điểm quanh 50% (thấp nhất: đội đi trước ở Tốc chiến 1 xúc xắc, 44,0%, chưa có ý nghĩa thống kê); đội có người 4/4 đầu tiên thắng 60–71%; đồng đội chặn ô hạ cánh 2,6–8,5% lượt đi. **Phát hiện cần quyết định**: Băng thắng 61,6% và Mộc 43,1% trong 2v2 (bot medium); chưa chỉnh gì (đặc tả: không đổi cân bằng trước khi có quyết định). Test mới: `phase6-regression.test.ts` (hai bản đồ, 1–2 xúc xắc, không chồng ô đồng đội, người xong không có lượt, 1v1/FFA không đổi) và `match/test/team.test.ts` (nối lại, máy giữ chỗ, meta).

## Phase 7 — Hoàn thiện

- Màn kết quả: tổng quân về đích của mỗi đội (n/8) cạnh điểm, mỗi thành viên có n/4 về đích, nền theo đội thắng, tên và danh tính đội tự đặt.
- Hợp đồng asset cập nhật (`TEAM_ASSET_CONTRACT.json` v0.2, `ASSET_CONTRACT.md`): danh tính Tứ Linh, khóa `art`, mặc định theo ô đội.
- Tài liệu này, `TEAM_2V2_BALANCE.md`, CHANGELOG và TASKS (T633–T640) đã cập nhật.

## Asset
Yêu cầu gửi Codex trong `docs/assets/ASSET_REQUESTS.json`. Đã giao và đang dùng: huy hiệu đội v2, emblem, vòng, cờ, bảng điểm, khung avatar, chỉ báo mục tiêu, ping, băng lời bình, hạt, âm thanh lời bình, nền thắng, bệ/ô xuất phát, thẻ phòng chờ, `ui.four_symbols_badges`. Hình riêng cho Bạch Hổ và Huyền Vũ cũng đã giao (v2). Hợp đồng: `docs/assets/TEAM_ASSET_CONTRACT.json`.

## Quyết định thiết kế
- Phase 2: người 4/4 bị bỏ lượt thay vì điều khiển quân đồng đội (theo đặc tả MVP); đội chỉ còn 1 người chơi thì đội đó đi ít lượt hơn. Mô phỏng chưa cho thấy mất cân bằng.
- Màu cá nhân là dữ liệu hiển thị, ngoài engine → không đổi `ENGINE_VERSION`, không ảnh hưởng 1v1/FFA.
- Server không cấm trùng màu (đặc tả cho phép); trùng thì cảnh báo và bắt buộc có ký hiệu cá nhân.

## Đối chiếu đặc tả

| Hạng mục | Trạng thái |
|---|---|
| Mô hình dữ liệu tách playerId/playerColor/seat/teamId/teamColor/teamEmblem | Xong (`identity.ts`, Phase 1) |
| Màu cá nhân trong phòng chờ (preset + HEX, cảnh báo, khóa khi vào trận, đồng bộ) | Xong |
| Luật 2v2 (8/8, người 4/4 nghỉ lượt, không chồng quân đồng đội, hết giờ) | Xong, có test và mô phỏng |
| Target Resolver, kỹ năng/vật phẩm không hại đồng đội | Xong, có fuzz test |
| AI đội | Xong nhưng **chưa chứng minh có lợi** |
| Phòng chờ hai đội, đổi đội/vị trí, xáo, điền máy, sẵn sàng, tên đội, đội trưởng | Xong |
| Bảng điểm, thẻ theo đội, lớp nhận diện quân, cờ đội, chỉ báo mục tiêu | Xong |
| Tin nhắn chiến thuật và ping (chỉ đồng đội, có giới hạn, tự hết hạn) | Xong; ping chưa chỉ vào quân cụ thể |
| Lời bình đội (7 sự kiện) | Xong |
| Màn kết quả đội | Xong |
| Mô phỏng cân bằng, hồi quy, nối lại, mọi bản đồ | Xong (Phase 6) |
| Danh tính Tứ Linh thay Thiên Long/Hỏa Phượng (yêu cầu bổ sung của chủ dự án) | Xong (hình riêng đủ bốn danh tính) |

## Danh sách tồn tại và việc cần quyết định

1. **Cân bằng nhân vật (cần quyết định)**: Băng 61,6%, Mộc 43,1% trong 2v2 (bot medium, ±3,9). Chưa chỉnh. Đề xuất ở `TEAM_2V2_BALANCE.md` §2.
2. ~~Hình riêng cho Bạch Hổ, Huyền Vũ~~: Codex đã giao v2 và game đã nối.
3. **AI đội** chưa chứng minh lợi thế đo được (48–51%, ±5,7).
4. **AI đọc thông tin ẩn**: Cần Dò Mạch/Máy Dò Bẫy dùng `state.traps` của đối thủ. Trái với "không dùng thông tin ẩn"; ảnh hưởng cả 4 người nên chưa sửa.
5. **Ping** chưa chỉ vào quân/ô cụ thể; vòng đội chưa đổi trạng thái (đang chọn/hoàn thành); hạt `crystal_*`/`ember_*` chưa dùng.
6. **Đội trưởng** do máy chọn ngẫu nhiên, nhường được (`room:captain`): đội toàn máy không có đội trưởng nên dùng tên/danh tính mặc định.
7. **Chưa kiểm thử tay**: hai trình duyệt thật cùng phòng, mạng chập chờn thật, ping trên máy thật (cần hai người). Bộ e2e đầy đủ đã chạy sau Phase 7: 22/22 pass (9,8 phút).
8. **Chưa làm**: mời bạn thẳng vào một đội (hiện mời bằng mã/link rồi tự ngồi); màu cá nhân cho chơi chung máy/hot-seat; khung chat nằm trong phòng chờ (hiện là cửa sổ nhỏ).
9. Phòng 2v2 yêu cầu chủ phòng chờ mọi người Sẵn sàng; chưa có hạn giờ tự đá người không sẵn sàng như chế độ khác.
