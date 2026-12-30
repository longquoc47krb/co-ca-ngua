# Changelog

## Unreleased — Buff Thủy

- Thủy Thế: hồi 4→3 lượt, tốn 40→35 (cấp 4: 34→30). `ENGINE_VERSION` 41. Trước buff Thủy thắng 43,0% trong 2v2; chưa đo lại với 2800 trận (đang chạy khi commit).
- Vite: cho phép host `.onrender.com`, `.vercel.app` (dev và preview).

## Unreleased — 2v2: đội trưởng ngẫu nhiên, nhường được

- Server chọn ngẫu nhiên đội trưởng mỗi đội (người thật), có thể nhường cho đồng đội (`room:captain`, nút "Nhường đội trưởng"). Chỉ đội trưởng chọn logo Tứ Linh và đặt tên đội. Bỏ `teamCaptainSeat`. Thêm 4 test server.

## Unreleased — Cân bằng Băng và Mộc

- Băng Vực: hồi 3→4 lượt, tốn 25→30 (cấp 3: 22→27). Cấm Địa (Mộc): hồi 4→3 lượt, tốn 35→30 (cấp 4: 32→27). `ENGINE_VERSION` 40. Đo trong 2v2: Băng 61,6%→55,0%, Mộc 43,1%→49,9%; Thủy giờ yếu nhất (43,0%). Xem `docs/design/TEAM_2V2_BALANCE.md` §5.

## Unreleased — 2v2 Phase 7: hoàn thiện

- Màn kết quả đội: n/8 quân về đích mỗi đội, n/4 mỗi thành viên. Hợp đồng asset v0.2 (Tứ Linh, khóa `art`). `TEAM_2V2_IMPLEMENTATION.md` có bảng đối chiếu đặc tả và danh sách tồn tại.

## Unreleased — 2v2 Phase 6: mô phỏng cân bằng và hồi quy

- `sim-team-balance.ts` + `docs/design/TEAM_2V2_BALANCE.md`: 2800 trận, 7 cấu hình. Không kẹt, đội/ghế cân bằng trong sai số; Băng (61,6%) mạnh và Mộc (43,1%) yếu trong 2v2. Chưa đổi cân bằng, chờ quyết định.
- Test hồi quy: `phase6-regression.test.ts` (mọi bản đồ, không chồng ô đồng đội, 1v1/FFA không đổi), `match/test/team.test.ts` (nối lại, máy giữ chỗ, meta tên/danh tính đội).

## Unreleased — 2v2 Phase 5: giao diện trận, Tứ Linh, tên đội, ping, lời bình

- Tên đội tự đặt (`room:teamName`, tối đa 16 ký tự, không trùng tên đội kia, khóa khi trận bắt đầu); hiển thị ở phòng chờ, huy hiệu đội và màn kết quả. Chỉ **đội trưởng** (người thật ngồi ghế thấp nhất của đội, `teamCaptainSeat`) được đổi.
- 2v2: chủ phòng chỉ bắt đầu khi mọi thành viên thật đã Sẵn sàng (`NOT_READY`), nút hiện "Chờ n người sẵn sàng".
- Engine: `TeamAnnounceTracker` suy ra 7 lời bình đội từ luồng sự kiện (chưa gắn giao diện); `cleanTeamName`.
- Asset: yêu cầu mới `ui.four_symbols_badges` (Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ) giao Codex.
- Chat ở sảnh chờ đã có (nút Trò chuyện trong phòng).
- **Danh tính đội = Tứ Linh** thay Thiên Long/Hỏa Phượng: Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ; mặc định Thanh Long | Chu Tước; đội trưởng chọn (`room:teamEmblem`), hai đội không trùng. Danh tính là dữ liệu hiển thị, không đổi engine.
- Giao diện trận 2v2: bảng điểm hai đội, thẻ người chơi gom theo đội (Bạn/Đồng đội/Đối thủ, khung avatar), lớp nhận diện quân trên bàn 3D (vòng đội, huy hiệu, ký hiệu, cờ đội), chỉ báo mục tiêu, lời bình đội có hoạt ảnh và âm thanh, ping chiến thuật cho đồng đội (`ping:send`), nền màn thắng theo đội.
- Asset: `ui.four_symbols_badges` và bộ hình riêng v2 cho Bạch Hổ, Huyền Vũ (`ui.team_identity_variants`, vòng, cờ, bảng điểm, khung avatar, hạt, nền thắng) đã giao và đã nối (`art` = `bach_ho`/`huyen_vu`).

## Unreleased — 2v2 Phase 4: phòng chờ đội và multiplayer

- Thẻ hình thức 1v1 / 4 người / 2v2 (tạo phòng và cài đặt phòng). Phòng chờ 2v2 có hai thẻ đội Thiên Long/Hỏa Phượng, ô A1 A2 B1 B2, chọn đội bằng cách ngồi ghế trống, nút Đổi đội / Đổi vị trí, Xáo đội, Điền máy.
- Server: `room:swap`, `room:shuffle`, `room:fillBots` (chỉ ở sảnh; chủ phòng đổi ai cũng được, người thường chỉ đổi với máy/ghế trống); bắt đầu trận 2v2 kiểm tra `teamLayoutProblem`. Mô tả luật 2v2 trong phòng cập nhật theo luật mới (nghỉ lượt khi về đủ 4 quân).

## Unreleased — 2v2 Phase 3: Target Resolver và AI đội

- `targeting.ts`: lớp mục tiêu SELF/ALLY/ENEMY/ALL_ALLIES/ALL_ENEMIES/BOARD, `relationOf`, `seatsIn`, `piecesIn`, `classesOf`, `targetsAllowed`; schema kỹ năng/vật phẩm có `targetClass` tùy chọn. Kỹ năng (`rivalSeats`, `hittable`) dùng resolver; `use_skill`/`use_item` bị từ chối nếu mục tiêu sai quan hệ (lớp chốt thứ hai ở engine/server).
- AI đội: tránh đứng trước quân đồng đội, giảm nguy cơ cho quân đồng đội, ưu tiên hoàn thành 4/4. Mô phỏng chưa đo được lợi thế (xem `docs/design/TEAM_2V2_IMPLEMENTATION.md`).
- Test: `targeting.test.ts`, `target-fuzz.test.ts` (fuzz 8 nhân vật + vật phẩm, không gây hại đồng đội), `team-ai.test.ts`; sửa 2 test `bot-items` cũ (túi mẫu chứa Kính Soi nên bot dùng nó); script `test/sim-team-ai.ts`.

## Unreleased — 2v2 Phase 2: luật đội và điều kiện thắng

- `ENGINE_VERSION` 39 (chỉ ván 2v2). Người đưa đủ 4/4 quân về đích: phát `player_completed`, bị bỏ qua lượt, không còn điều khiển quân đồng đội (bỏ `bodyOf`). Đội thắng khi đủ 8/8; hết giờ xét số quân về đích, tiến độ, rồi điểm đội.
- Không dừng chung ô với quân đồng đội (ngoại lệ: ô ra quân của mình và ô an toàn). Lùi về vị trí cũ cũng không đè lên đồng đội.
- Test: `team-rules.test.ts`, cập nhật `teams.test.ts`; mô phỏng `test/sim-team.ts` (400 trận, không kẹt, A/B ≈ 50%).

## Unreleased — 2v2 Đấu đồng đội: Phase 0–1 (danh tính đội, màu quân cá nhân)

- Dữ liệu đội `packages/content/packs/teams.json`: Thiên Long (`azure_dragon`, #38BDF8) và Hỏa Phượng (`crimson_phoenix`, #FB7185), 4 ký hiệu cá nhân, bảng màu preset, ngưỡng cảnh báo. Tên đội hiển thị đổi từ Đội A/B thành Thiên Long/Hỏa Phượng.
- Engine `identity.ts`: `buildIdentities` (playerId, playerColor, playerSymbol, seatIndex, teamId, teamColor, teamEmblem, teammateId, finishedPieces, teamProgress), `teamIdOf`, chuẩn hóa HEX, tương phản WCAG, khoảng cách màu ΔE, `colorWarnings`. `allied()` dựa vào `teamId`. Màu quân không nằm trong `MatchState` (không đổi `ENGINE_VERSION`, 1v1/FFA không đổi).
- Màu quân tự chọn: sự kiện `room:color` (server kiểm tra HEX, chỉ đổi ở sảnh khi chưa Sẵn sàng, khóa khi trận bắt đầu, không cấm trùng màu). Màu đi cùng thông tin phòng/trận tới mọi máy khách; tô lên áo, đế, chuồng và đường về đích.
- Giao diện: nút "Màu quân" trong phòng chờ (chủ phòng đặt cho máy): bảng preset, color picker, nhập HEX, xem trước quân + ký hiệu + mặt bàn, màu yêu thích, mặc định, cảnh báo giống người khác / gần màu phe / khó nhìn. Thẻ người chơi 2v2 hiện ký hiệu cá nhân.
- Yêu cầu Codex: 14 asset `ui.team_*`, `ui.player_symbols`, `ui.target_indicators`, `ui.ping_icons`, `vfx.team_particles`, `audio.team_announcer_sfx` (`ASSET_REQUESTS.json`, REQUESTED), hợp đồng `docs/assets/TEAM_ASSET_CONTRACT.json`, tài liệu `docs/design/TEAM_2V2_IMPLEMENTATION.md`.

## Unreleased — xem trước tuyệt chiêu

- Bảng Nhân vật có nút "Xem tuyệt chiêu": sân nhỏ diễn lại chiêu từng bước (tầm, số ô đẩy lùi, độ chậm lấy từ `skills.json`, theo cấp gốc), có chú thích, nút Xem lại và nút phát cảnh cut-in dùng trong trận.

## Unreleased — Balance V30: giá và phạm vi vật phẩm

- Sửa lỗi chat: chọn sticker/câu nhanh giờ ghi một dòng vào khung trò chuyện (bong bóng trên thẻ người chơi có thể nằm ngoài màn hình nhỏ), đóng bảng chọn sau khi chọn và báo lỗi khi bị giới hạn 3 giây/lần thay vì im lặng.
- Server: khởi động trên máy chủ thật (`RENDER=true` hoặc `NODE_ENV=production`) mà thiếu `DATABASE_URL` thì báo `LỖI CẤU HÌNH` và thoát, thay vì lặng lẽ lưu vào file `db.json` (mất mỗi lần deploy). Bỏ qua khi đặt `CCN_STORE=json`, `CCN_PERSIST=0` hoặc `CCN_ALLOW_FILE_STORE=1`. Test `storage-check.test.ts`.
- Băng Vực: đối thủ gần nhất trong vùng đứng im 2 lượt (`freezeNearest`, như Đóng Băng; có khiên thì khiên đỡ và mất); các đối thủ sau vẫn chậm 60% / 30% theo khoảng cách và bị hút năng lượng như cũ. Gần nhất tính theo khoảng cách, hòa thì quân tiến xa hơn. Bot tính thêm giá trị đóng băng.
- Cấm Địa: rễ tồn tại 3 vòng (trước 2); bậc cấp 4 kéo dài 4 vòng.
- Sửa lỗi giao diện: nút kỹ năng trên điện thoại gồm tên một dòng và lý do khóa ở dòng nhỏ (tối đa 2 dòng), không còn tràn hay xuống ba dòng ở màn 320 px.
- Nhạc riêng từng bản đồ đã ghép (Codex giao `audio.music_thao_nguyen`, `audio.music_pho_viet`, `audio.music_xuan_phu_quy` v1, mỗi gói có `match` lặp 0,1–96,1 s và `victory`). Đã kiểm trong trình duyệt: trận ở mỗi bản đồ phát đúng bài của bản đồ đó, menu vẫn dùng nhạc chung.
- Luật: đá được quân đối thủ đặt lại chuỗi ra 1 hoặc 6 liên tiếp về 0 và được tung tiếp, xử lý trước giới hạn 3 lần. Lần thứ 3 liên tiếp ra mặt thêm lượt nay vẫn được đi nước đó (trước đây mất lượt ngay khi tung); chỉ mất lượt sau khi đi nếu không đá được quân. ENGINE_VERSION 38. Test mới `chain-reset.test.ts`.
- Bản đồ Xuân Phú Quý (id `xuan-phu-quy`): ghép 15 asset READY (bàn, ô, chuồng, biểu tượng giữa, cổng chuồng, xúc xắc, ba lớp nền, chậu hoa quanh tường), `lift` 41 và `liftPortrait` 27, giữ `hideCorners` vì bàn đã có bốn đèn lồng. Chọn bản đồ ở màn thiết lập; chạy được cả bàn 48 và 56 ô.
- Nhạc riêng từng bản đồ: `arena.<id>.json` có trường `music` (gói `audio.music_<bản đồ>` gồm hai bài `match`, `victory`); thiếu hoặc chưa giao thì dùng `audio.music` chung, menu luôn dùng nhạc chung. Thể loại: Thảo Nguyên sử thi kèn trống, Phố Việt lo-fi jazz nhẹ, Xuân Phú Quý nhạc Tết vui tươi nhịp nhanh. Đã đặt yêu cầu cho Codex (3 gói, trạng thái REQUESTED).
- Hạn chế lạm dụng cửa hàng: sau mỗi lần mua phải chờ 2 vòng (`shop.cooldownRounds`) mới mua tiếp, và mỗi món đã mua trong trận làm giá của người đó tăng thêm 20% (`shop.priceStep`, giá = niêm yết × (1 + 0,2 × số món đã mua)). Vẫn tối đa 1 món mỗi lượt, không phân biệt người dẫn đầu, không hạn chế danh mục. Máy chủ báo `shopCount`, `shopWait` cho người xem; cửa hàng hiện giá thật và số vòng phải chờ.
- Sửa lỗi: màn dọc trên điện thoại, nút Thống kê không bấm được vì vùng chạm của nút Cửa hàng phủ cả hàng (nút để position: static nên vùng chạm bám theo thẻ cha); nay mỗi nút có vùng chạm riêng.
- Giá cửa hàng riêng từng món: vật phẩm có thêm trường tùy chọn `shopPrice` (bỏ trống = giá theo độ hiếm). Món mạnh đắt hơn: Ngọc Hoán Đổi 120, Túi Thần Tài 110, Thiên Ấn 100, Sóng Thần 80, Lò Luyện Đan 75, Sóng Ngược 60, Áo Lửa 50, La Bàn 50, Lùi Bước 35, Rễ Cuốn 35, Giày Gió 35, Thêm Một Điểm 25; món yếu rẻ hơn: Sen Thời Gian 70, Hổ Phách Vĩnh Cửu 50, Xúc Xắc Định Mệnh 45, Lông Phượng 45, Nước Mát 20. Tiêu đề nhóm trong cửa hàng ghi giá thấp nhất.
- Chi phí dùng riêng từng món (`energyCost` trong `items.json`, theo phép đo `item-power`): Ngọc Hoán Đổi 60 (trước 55), Bùa Sóng Ngược 30, Bùa Áo Lửa 25 (trước 15), Bùa Đóng Băng 15, Gông Nặng 15, Bùa Tung Lại 15, Bùa Rễ Cuốn 20, Đồng Xu May Mắn 12, Lò Luyện Đan 40, Hổ Phách Vĩnh Cửu 25, Xúc Xắc Định Mệnh 20, Áo Giáp Vàng 15, Khóa Miệng 15. Chi tiết ở `docs/balance/ITEM_POWER_V28.md`; chưa mô phỏng lại.
- Giảm: Sóng Thần lùi 6 ô trong tầm 12 (trước: 8 ô, không giới hạn tầm); La Bàn +2 (trước +3), giá 20; Hàng Rào Gai 2 vòng, giá 20; Cổng Dịch Chuyển 30; Túi Thần Tài 50; Thêm Một Điểm 20; Pháo Hiệu Triệu Quân 20.
- Tăng: Lông Phượng 4 lượt, giá 20; Vảy Rồng 3 lượt, giá 20; Khiên Đá 2 vòng; Bom Khói 3 lượt, giá 15; Tường Đá 4 vòng, giá 15; Khiên Neo 4 lượt, giá 10; Trận Hút Linh 40%, giá 25; Cờ Săn Lùng thưởng 30, Chiến Lợi Phẩm 45, Huy Chương 35 (cả ba giá 10); Gương Nhân Bản sao chép tới hiếm, giá 15.
- Chỉ giảm giá: Sen Thời Gian 30, Bàn Tay Thần Trộm 25, Đá Mài 5, Thanh Tẩy 10, Đóng Băng 10, Tung Lại 10, Phá Khiên 15, Đổi Chỗ 15, Song Kiếm 15.
- ENGINE_VERSION 35.
- Nới lại: Sóng Thần lùi 7 ô trong tầm 16; Cổng Dịch Chuyển giá 25. ENGINE_VERSION 36.
- Bot (mức vừa, khó) giữ đủ năng lượng cho vật phẩm ưu tiên cao hơn trong túi, không tiêu vào món phụ như Tung Lại, Đồng Xu.

## Unreleased — giá năng lượng riêng cho vật phẩm (Balance V29)

- Trường tùy chọn `energyCost` trên vật phẩm ghi đè giá theo độ hiếm. ENGINE_VERSION 32.
- Tăng: Ngọc Hoán Vị 55, Túi Thần Tài 45, Sóng Thần 38, Hộp Song Sinh 40, Đi Ngược 28, La Bàn 25, Dép Gió 20, Đẩy Lùi 20, Bình Hút Khí 20, Thêm Một Điểm 15.
- Giảm: Thiên Ấn 30, Vảy Rồng 25, Đóng Băng 15, Gương 15, Khiên Neo 15, Huy Chương 15, Gông Nặng 10, Đá Mài 10, Mắt Tiên Tri 10, Ống Nhòm 5, Máy Dò Bẫy 5, Dấu Săn 5.
- Cửa hàng ghi giá dùng của từng món.
- Trường tùy chọn `usesPerMatch` (số lần mỗi người dùng một món trong trận; trạng thái `itemUses`). ENGINE_VERSION 33.
- Ngọc Hoán Vị: tầm 24 → 16 ô, 1 lần mỗi trận. Đi Ngược: 1 lần mỗi trận. Dép Gió: chuyển sang dùng trước khi tung (chọn ±1 khi chưa biết kết quả).
- Cơ chế `reverse` có tham số tùy chọn `max`; Đi Ngược lùi tối đa 3 ô. ENGINE_VERSION 34.
- Sửa lỗi Hộp Song Sinh tự nhân bản chính nó (dùng tới ~19 lần mỗi trận): nay không nhân bản món sao chép, mỗi loại thêm một bản và tôn trọng giới hạn trùng.

## Unreleased — nhãn vật phẩm và ưu tiên AI

- Vật phẩm có trường bắt buộc `tags` (dice, move, displacement, cc, debuff, buff, shield, immunity, aoe, global, trap, barrier, steal, energy, cooldown, info, inventory, deploy, capture_reward, extra_turn, random), đã gán cho đủ 64 món.
- `ai.priority` (0–100, mặc định 50): bot xét kỹ năng và vật phẩm ưu tiên cao trước. `ai.when` (behind, leading, enemy_near_goal, own_threatened, early, late): bot mức vừa và khó chỉ dùng khi thỏa ít nhất một tình huống, để dành vật phẩm khống chế hay phòng thủ cho đúng lúc. Hàm `situation()` trong bot.ts. Test mới `item-ai-meta.test.ts`.
- Chưa đổi luật: engine vẫn nhận diện tác dụng theo `op`; chuyển sang dùng `tags` là bước sau.
- Sửa lỗi: dùng Sen Thời Gian (hoặc kết quả thêm lượt của Xúc Xắc Định Mệnh) rồi bỏ lượt vì không có nước đi thì trước đây mất luôn lượt thưởng; nay vẫn được tung tiếp. ENGINE_VERSION 31.
- Lượt có thêm `itemsUsed` (id vật phẩm đã dùng trong lượt cá nhân); bot không dùng bản thứ hai của cùng vật phẩm trong một lượt.
- Phép đo `item-power`: hai ghế (và cả đối chứng) có cùng túi nền gồm Đẩy Lùi, Đóng Băng, Bẫy Rễ, Hàng Rào Gai (trước: Gông Nặng, Ống Nhòm), để vật phẩm phòng thủ, chống khống chế, khóa túi, cướp có thứ để tác động. Mặc định hai ghế có nhân vật xoay vòng theo trận (tham số `nochars` để tắt), để vật phẩm hồi chiêu và câm lặng có tác dụng. Tham số `cost` giữ chi phí năng lượng thật và năng lượng khởi đầu như trận thật, để đo được vật phẩm năng lượng.

## Unreleased — bot dùng vật phẩm cơ chế mới, đo sức mạnh vật phẩm

- Bot (`judgeNew` trong bot.ts) biết dùng hầu hết vật phẩm cơ chế mới (hút năng lượng, cướp/khóa/nâng cấp/nhân đôi, hổ phách, rào chắn, đánh dấu, thưởng đá, xuất quân, tách nước đi, phá bẫy…); số vật phẩm bot dùng được trong phép đo từ 26 lên 49/64. Test mới `bot-items.test.ts`.
- Phép đo sức mạnh vật phẩm: `packages/engine/test/item-power.ts`, báo cáo `docs/balance/ITEM_POWER_V28.md` (có đề xuất chi phí; chưa áp dụng).

## Unreleased — cửa hàng vật phẩm trong trận

- Nút **Cửa hàng** (giỏ hàng, phím B) nằm ngay cạnh nút Thống kê. Mua vật phẩm bằng **năng lượng**, danh mục cố định gồm mọi vật phẩm, giá theo độ hiếm: thường 15 · khá 25 · hiếm 40 · sử thi 60 · huyền thoại 90 (`item_balance_config.json` → `shop`).
- Luật: chỉ ở lượt của mình, tối đa 1 món mỗi lượt (giữ qua các lượt thêm), túi đầy 6 ô thì không mua; vẫn theo giới hạn trùng (2) và huyền thoại (1) của túi. Hành động mới `buy_item`, sự kiện `item_bought` và `energy` lý do `shop`; máy chủ kiểm tra lại hoàn toàn. ENGINE_VERSION 30.
- Bot chưa biết mua (ngoài phạm vi).

## Unreleased — hút năng lượng theo %, trần năng lượng mới

- Hút và tiêu hao năng lượng tính theo **% năng lượng hiện có** của người bị hút (làm tròn, tối thiểu 1): Lôi 20%, Mộc 10%, Băng 16% / 12% / 6% theo khoảng cách, Bình Hút Khí 50%, Trận Hút Linh 30% mỗi đối thủ. Người nhiều năng lượng bị hút nhiều, người cạn thì ít bị hút. Khóa dữ liệu đổi thành `drainPercent` và `percent`.
- Trần năng lượng cơ bản 100 → 150, mỗi cấp +50 (tối đa 350 ở cấp 4, trước đây 200). Hồi đầu lượt 4 → 5. Thưởng đá 15/25/35 → 20/35/50. Thưởng về đích 10 → 25. Người đá nhiều giàu hơn rõ rệt. Chưa mô phỏng lại cân bằng; chi phí kỹ năng và vật phẩm giữ nguyên nên tương đối rẻ hơn. `ENGINE_VERSION` 29.

## Unreleased — bảng xếp hạng trong bảng thống kê

- Bảng "Thống kê trận" thêm cột Hạng và Điểm: hàng sắp theo điểm dẫn đầu (cùng cách tính với thưởng đá người dẫn đầu), người dẫn đầu rõ ràng có vương miện, chú thích cách tính điểm ngay dưới bảng. Dữ liệu lượt thêm `standings` và `leader` (công khai).

## Unreleased — nhạc nền "Hyperfun"

- Nhạc sảnh và trận đổi sang hai đoạn loop của "Hyperfun" (Kevin MacLeod, CC BY 4.0), `audio.music` v5; nhạc chiến thắng giữ nguyên. Cài đặt có mục "Bản quyền nhạc nền" ghi công đúng yêu cầu giấy phép. Vẫn một bài tại một thời điểm, chuyển bài mờ dần, theo âm lượng và công tắc nhạc.

## Unreleased — nền Phố Việt v3

- Ghép `background.pho_viet_far` v3 (Codex): bờ hồ nâng lên ngang mép trên bàn cờ, sân gạch kéo xuống đáy, thêm hàng rào trụ đá và xích ven hồ. Bàn nằm hoàn toàn trên sân gạch; tháp Rùa và cầu Long Biên vẫn thấy rõ ở desktop và điện thoại dọc. Không đổi code, vị trí bàn hay camera.

## Unreleased — nhặt vật phẩm không giới hạn theo lượt, thưởng đá người dẫn đầu

- Bỏ giới hạn "một vật phẩm mỗi lượt": quân dừng bằng xúc xắc trên ô vật phẩm luôn nhặt được, kể cả ở lượt thưởng hoặc viên xúc xắc thứ hai. Đo trên 300 trận bot: trước đây 4,4% lần dừng trên ô vật phẩm bị bỏ lỡ vì giới hạn này. Khóa `maxPickupsPerTurn` bị xóa khỏi cấu hình.
- Đá quân của người đang dẫn đầu được thưởng thêm 15 năng lượng (`energy.gain.leaderCapture`), ngoài thưởng đá thường. Người dẫn đầu tính theo điểm: +40 mỗi quân về đích, +1 mỗi ô đã đi, +5 mỗi quân đã đá, −3 mỗi lần bị đá (`energy.leader`), và phải hơn người nhì ít nhất 10 điểm. Tự đá hoặc đá đồng đội không được thưởng thêm. `ENGINE_VERSION` 28.

## Unreleased — cân bằng V26

- Vân: hồi chiêu 6→8, năng lượng 40→50 (thắng 4 người 32,4% → 25,4%). Lôi: hồi chiêu 5→4, năng lượng 35→30, lùi 5/4/3 (17,2% → 22,3%). Băng: hồi chiêu 3, năng lượng 25, hút 8/6/3 (16,8% → 17,7%). Mộc: hồi chiêu 4, năng lượng 35 (18,4% → 20,3%). Báo cáo: `docs/balance/BALANCE_V26.md`; bot "vừa", có vật phẩm, 3000 trận.

## Unreleased — sửa lỗi nền bị che khi máy chọn vật phẩm

- Dòng "… đang chọn vật phẩm…" thiếu `position`, nên giãn kín khu bàn cờ và che nền; nay là nhãn nhỏ ở trên bàn cờ.

## Unreleased — màn chào và màn chính theo ảnh mẫu mới

- Bố cục chung: logo và ngựa bên trái; bảng gỗ với ba nút vàng, xanh, tím và hàng ô chức năng bên phải; thẻ người chơi và các nút tiện ích ở trên cùng.
- Màn chính: "Chơi online" mở danh sách phòng, trong đó có nút tạo phòng mới. Bỏ hai mũi tên đổi nhanh màu áo, còn nút "Đổi áo".

## Unreleased — băng dùng vật phẩm

- Dùng vật phẩm hiện băng cùng kiểu với băng combo: cánh và hào quang theo màu độ hiếm, ảnh vật phẩm trong huy hiệu, tên chữ vàng, người dùng và tác dụng ở dưới. Vật phẩm đặt bẫy vẫn giấu. Thời lượng và luật không đổi.
- Dùng tranh và tiếng của Codex cho 5 độ hiếm (A29); khi chưa tải được (vd. offline lần đầu) thì vẽ tạm bằng CSS.

## Unreleased — bật chế độ thử nghiệm trên điện thoại

- Ở màn "Chơi với máy" chạm 7 lần liền vào tiêu đề để bật hoặc tắt (từ lần thứ 4 có nhắc số lần còn lại). Cách mở bằng console và phím F2 vẫn giữ.

## Unreleased — 2 xúc xắc: cặp 1 và 6 được tung tiếp

- Chế độ 2 xúc xắc: thêm lượt khi ra đôi **hoặc cặp 1 và 6** (trước chỉ ra đôi). Chế độ 1 xúc xắc không đổi. `ENGINE_VERSION` 26.

## Unreleased — vào chuồng không cần đúng cửa

- **Cổ điển, Siêu cấp:** quân trên đường đua không còn phải dừng đúng cửa chuồng; điểm dư sau cửa leo thẳng lên bậc tương ứng, vượt quá bậc 6 thì không đi được. Trong chuồng vẫn leo từng bậc và phải tung đúng số bậc kế tiếp.
- Bỏ "giai đoạn cuối" (bỏ đúng số khi có quân lên bậc 6). `ENGINE_VERSION` 25.

## Unreleased — lời bình khi đá quân (Combo Announcer)

- Thay Song Cước / Tam Cước / Liên Hoàn Cước bằng DOUBLE KICK → LEGENDARY (2 đến 8+ cú đá trong một lượt, kể cả lượt tung thêm), cùng FIRST KICK, REVENGE, SHUTDOWN, WIPEOUT, DREAM CRUSHER, NOT TODAY, FIRST FINISH, VICTORY. Chỉ trình diễn, không đổi luật hay phần thưởng.
- Engine phát hiện danh hiệu (`announce.ts`), phát sự kiện `announce` và `kick_blocked` nên mọi máy nhận giống nhau và nối lại không phát lại. `ENGINE_VERSION` 24.
- Web: hàng đợi ưu tiên, băng phía trên bàn cờ, hạt canvas, rung bàn (tắt được), giọng thông báo có âm lượng riêng, giảm chuyển động. Bảng thử lời bình chỉ có ở bản dev (F4 hoặc `?announcer`).
- Cấu hình: `packages/content/packs/announcer.json`. Yêu cầu Codex A27 (`docs/assets/CODEX_PROMPT_ANNOUNCER.md`); Codex đã giao và game đã ghép (v2); thiếu asset thì vẫn dùng CSS/canvas.
- Băng nhiều lớp A27 v2 (cánh, huy hiệu, ngọc, hào quang, chữ serif vàng). Dùng 15 gói `ui.announcer_layers_*` của Codex (A28), tải khi cần, không precache; gói chưa tải kịp thì hiện băng atlas v2.
- Màn diễn kiểu điện ảnh: tụ năng lượng, cánh bung, huy hiệu, chữ đập (giọng đọc và tiếng va chạm phát đúng lúc này), sóng xung kích, giữ có ngọc nhấp và vệt sáng, thoát thu nhỏ trôi lên. 8 preset riêng cho danh hiệu đặc biệt (`fx` trong `announcer.json`); nâng combo không diễn lại từ đầu. Bảng thử chỉnh được tốc độ, mật độ hạt, thời gian, preset.
- Không còn dùng `ui.combo_banner`.
- Mô phỏng 3.000 ván bot Khó: số lần đá đạt bậc 2: 5537, 3: 580, 4: 51, 5: 4, 6: 1; chưa lần nào đạt 7 hoặc 8+.

## Unreleased — cấp độ, 20 vật phẩm mới, luật ô, cut-in 3 giây

- **Bản đồ:** chọn khi tạo trận (chơi với máy hoặc chủ phòng online), cả phòng thấy cùng một cảnh; luật và đường đi không đổi. Có Thảo Nguyên Huyền Thoại (mặc định, cảnh tràn màn hình, nền ba lớp, đốm sáng, đuốc). Khi chọn có ảnh xem trước của từng bản đồ.
- **Bản đồ Phố Việt:** phố cổ, Tháp Rùa, cầu Long Biên, tường hoa giấy, cổng chuồng và xúc xắc riêng.
- Sửa biểu tượng trên đầu quân hiện dấu "?" (Phản chiếu, Ẩn mình, Hồi sinh và 5 trạng thái khác): nay dùng atlas 16 biểu tượng.
- Sửa huy hiệu lên cấp không hiện ở cấp 2–4.
- Thảo Nguyên Huyền Thoại chuyển sang đêm trăng (nền, hoa lá, ánh sáng, đom đóm). Nền Phố Việt vẽ lại để thấy Tháp Rùa, hồ và cầu Long Biên.
- Bốn đuốc góc bàn Thảo Nguyên: lửa bập bùng lệch pha, quầng sáng, ánh hắt cục bộ, tàn lửa (theo mức đồ họa).
- Ngựa hí khi ra quân, lên chuồng, đá đối thủ, lên cấp và dùng kỹ năng nhân vật.
- Vật phẩm năng lượng lời hơn: Nước Thần Kỳ 20→35, Trận Hút Linh 10→20 mỗi đối thủ, Dấu Săn 20→30, Chiến Lợi Phẩm 25→35. Sửa mô tả Bình Hút Khí (hút 35).
- Bẫy Rễ và Bùa Bẫy Rễ: chạm thẳng ô trên bàn để đặt (chạm lại để xác nhận).
- **Cổng chuồng:** mỗi người phải đưa một quân dừng đúng ô trước cổng để mở đường vào chuồng (mở một lần, giữ đến hết trận). Ảnh hưởng chủ yếu tới Tốc chiến và giai đoạn cuối. Cổng 3D `prop.home_gate` có animation mở, tia sáng, âm thanh và thông báo; bot biết ưu tiên mở cổng.
- **Tường thành 3D:** ô bị Tường Đá / Hàng Rào Gai chắn nay hiện thành đá `prop.barrier_wall` (rỗng giữa, cờ và khiên màu chủ tường) thay ảnh phẳng.
- **Hỏa Long:** đá được quân thì quân đó đi tiếp phần điểm còn lại (tầm lao trừ khoảng cách; 2 xúc xắc tính theo viên lớn) như nước đi thường: đá thêm quân gặp trên đường, theo luật chặn, chướng ngại, bẫy và đúng số vào chuồng; không đi hết thì đi được bao nhiêu hay bấy nhiêu. Lao không đá được ai thì dừng tại chỗ. Vẫn được tung tiếp khi đá.
- **Giao diện theo Nông trại tuổi thơ** (`assets/source/teams/CLAUDE_UI.md`): sảnh dùng cùng đồng cỏ, chiếu và bảng gỗ với màn chào; chế độ và hình thức là nút có ảnh; huy hiệu đội; màn đội thắng; ô an toàn `prop.tile_safe`; hiệu ứng `vfx.fx_energy_drain` khi bị rút năng lượng; camera tự căn bàn theo khung; hộp thoại trên điện thoại trượt từ đáy.
- **Trò chuyện trong trận:** bỏ nút trên thanh công cụ; nhật ký và tin nhắn neo sát đáy (máy tính tối đa 40% màn, điện thoại dọc 3 dòng, chạm để mở), nút biểu cảm cạnh ô nhắn.
- **Sửa lỗi:** kỹ năng chưa dùng được nay hiện nút mờ kèm lý do (trước đó nút biến mất, bảng vẫn ghi "Sẵn sàng"); khung nhật ký không còn đè lên thẻ người chơi.
- **Bảng chọn vật phẩm:** khi là quà hỗ trợ (nhiều lượt chưa nhặt được) thì nói rõ lý do; khi người khác đang chọn thì ghi tên người đó.
- **Tủ đồ ngựa mới:** ghép 3 kiểu bờm, 6 màu lông, 10 màu áo (không trùng trong một trận), 4 kiểu áo hoặc không áo; thay ngựa áo khoác cũ, gồm 4 áo tài xế công nghệ (chọn sẵn màu gợi ý), khăn lụa, bà ba, giáp tre. Ngựa ghép có bộ biểu cảm riêng tô theo màu lông.
- **Cân bằng (Owner chỉnh):** đổi năng lượng mỗi lượt, giá và hồi chiêu một số kỹ năng. Hướng dẫn có mục Năng lượng và giá kỹ năng, đọc trực tiếp từ dữ liệu; mô tả kỹ năng không còn ghi cứng số lượt hồi chiêu.
- **Người chơi mới:** tour khoanh sáng ở màn chào, trang chủ và trận đầu (bỏ qua được, xem lại từ Hướng dẫn); màn chào có nút Hướng dẫn.
- **Sửa lỗi bố cục:** nút kỹ năng đang khóa thu nhỏ vào khung kỹ năng ở cột phải; bảng chi tiết vật phẩm luôn thấy nút Dùng / Bỏ.
- **Hỏa Long (2 xúc xắc):** đá mọi quân đối thủ trên đường tới đích, không chỉ quân được chọn.
- **Cài đặt ở màn chính:** chuyển động, đồ họa, cảnh tuyệt chiêu chỉnh được từ màn chào và trang chủ, có hiệu lực ngay (đổi đồ họa giữa trận dựng lại bàn cờ).
- **Chơi tiếp trận đang dở (chơi với máy):** trận được lưu sau mỗi hành động; thoát, tải lại hay đóng tab đều chơi tiếp được từ màn chào, trang chủ hoặc màn thiết lập. Trận đã chỉnh bằng chế độ thử nghiệm không lưu.
- **Tốc chiến (chốt lại):** luật đi giống Cổ điển (1 và 6 thêm lượt, hai quân mình đứng chung ô), chỉ khác: mở màn mỗi người có 1 quân ở ô xuất phát, lên chuồng theo số bất kỳ (dư thì không đi), không giới hạn thời gian, quân đầu tiên lên bậc chuồng 6 là thắng ngay (đấu đội: đội đó thắng), những người còn lại xếp theo số quân đã đá. Áp dụng cho cả 1 và 2 xúc xắc.
- **Kỹ năng Bẫy Rễ** (hiện chưa nhân vật nào dùng; Mộc đang dùng Cấm Địa): đi ngang qua cũng dính (bị chặn tại ô bẫy rồi lùi 4 ô; khiên đỡ được). Vật phẩm Bùa Bẫy Rễ vẫn chỉ nổ khi dừng đúng ô. Áp dụng cho nước đi bằng xúc xắc, kể cả đoạn đi thêm của Phong.
- **Khiên:** không còn chặn đường. Đối thủ tung đúng số vẫn đi vào được ô có quân mang khiên: không đá được, khiên vỡ, hai quân đứng chung ô. Khiên phản chấn vẫn đẩy lùi như cũ. Áp dụng mọi chế độ.
- **Bẫy ở ô an toàn:** kỹ năng Bẫy Rễ đặt được lên ô góc an toàn khi ô đó đang trống (ô ra quân vẫn không được).
- **Bùa Bẫy Rễ (vật phẩm):** đi ngang qua cũng dính, lùi 3 ô (trước là 6), mỗi người tối đa 2 bẫy, đặt được tại ô quân mình hoặc 1–3 ô phía sau, gồm ô an toàn đang trống.
- **Bạn bè:** tìm theo ID hoặc tên, gửi và chấp nhận lời mời, kết bạn với người trong phòng; nhắn tin (giữ 100 tin mỗi cặp) và biểu cảm; xem thống kê của bạn; mời bạn vào phòng (người vắng mặt thấy trong tin nhắn) và chép link mời.
- **Chơi online:** mỗi quyết định có 12 giây, kèm đồng hồ đếm ngược trên bàn cờ.
- **Màn tải hai chặng:** mở game tải phần giao diện rồi mới vào sảnh, phần còn lại tải ngầm và phải đủ trước khi vào trận; file lỗi thì hiện nút "Thử lại".
- Yêu cầu Codex tủ đồ mới (3 kiểu bờm, màu lông, màu áo không trùng, 4 kiểu áo): `docs/assets/CODEX_PROMPT_WARDROBE.md`.
- **Giai đoạn cuối (Cổ điển, Siêu cấp):** khi quân đầu tiên của bất kỳ ai lên tới ô chuồng số 6, từ đó đến hết trận bỏ luật đúng số: đổ dư vẫn vào chuồng, leo tự do trong chuồng, dừng ở ô trống cao nhất. Áp dụng cho mọi người.
- 18 effect op mới, mỗi op 2 vật phẩm khác phạm vi (hút năng lượng, trộm/khóa/nâng cấp/nhân bản vật phẩm, miễn đẩy, tường chắn, tua lại vị trí, tăng hồi chiêu, ngưng đọng, đánh dấu săn, thưởng khi đá, triệu quân, chia bước, xem túi/bẫy, xuyên chướng ngại, ngẫu nhiên); túi còn 64 vật phẩm, đã lọc trùng chức năng (bỏ `day_troi_chan`). Bot bỏ qua các op mới.
- Chế độ thử nghiệm (offline): mở khóa bằng console `ccn.sandbox()`, trong trận nhấn F2 để chỉnh năng lượng, hồi chiêu, cấp độ, túi, đối thủ.
- Màn chơi điện thoại: bàn cờ cố định (hàng người chơi/túi/actionbar cao cố định), túi 6 ô một hàng, thẻ đối thủ dạng lưới không chồng; xoay ngang dùng bố cục 3 cột. Dùng "Ống Nhòm/Mắt Tiên Tri" hiện bảng túi đối thủ, "Máy Dò Bẫy/Cần Dò Mạch" nhấp nháy ô bẫy; test rà soát mọi vật phẩm dùng được.
- Túi 6 ô (lưới 3×2, phím Q W E A S D), nút + bảng thống kê trận (phím T), thẻ phải có nút thống kê.
- Lôi Chấn: chủ các quân trúng sét bị Câm lặng 1 vòng (op `chain_lightning.silenceTurns`); Welcome "Nông trại tuổi thơ" (`FarmWelcome`, tự dùng khi đủ `background.welcome_farm` + `ui.welcome_farm` READY, không thì giữ giao diện cũ); theme thêm welcomeBackground/welcomeArt; e2e `welcome.spec.ts` dùng fixture. Mô tả kỹ năng Vân/Lôi/Băng/Hỏa cập nhật theo số cân bằng mới.
- Cân bằng V23: chỉnh Vân/Phong/Hỏa/Lôi/Băng (Hàn Ấn chậm suốt thời gian hiệu lực, tầm 6/12/18); thẻ người chơi hiện "Lv N" (docs/balance/BALANCE_V23.md).
- Yêu cầu Codex `ui.item_art_v4` (26 ảnh, `docs/assets/CODEX_PROMPT_ITEMS_V4.md`); web tự nạp khi có asset. Bàn 3D vẽ tường chắn (`TurnInfo.barriers`; dùng `vfx.barrier_tile` của Codex); playback có log cho sự kiện vật phẩm mới.
- **Cấp độ:** tổng số quân đá đạt 2/4/7/10 thì lên cấp 1–4; mỗi cấp nâng trần năng lượng +25 (100 → 200) và hồi đúng phần trần mới. Sự kiện `level_up`, `TurnInfo.levels`, hiệu ứng lên cấp (tạm bằng CSS + âm tổng hợp). Yêu cầu Codex A26: `vfx.level_up_burst`, `ui.level_badge_atlas`, âm `level_up` (xem `docs/assets/CODEX_PROMPT_LEVEL_UP.md`).
- **20 vật phẩm mới (A25):** ảnh Codex `ui.item_art_v3`; cơ chế mới `reroll_die.keepBest`, `cooldown_reduce`, `extra_turn`, `status_area`, trạng thái `reflect`/`stealth`/`revive`. Thiên Ấn dùng Ngủ + Chậm nặng (Câm lặng bị chặn bởi giảm hiệu quả khống chế dồn).
- **Luật ô:** quân đứng ở ô ra quân của chính nó không bị đá; tối đa 3 quân cùng màu một ô đường vòng (luật có ghép cặp). `ENGINE_VERSION` 22.
- **Cut-in:** dài 3 giây (rút gọn 1,8 giây); hiệu ứng lên quân cờ chạy sau khi cut-in tắt, qua sự kiện `CINEMATIC_ENDED` và tùy chọn `onEnd`.

## Unreleased — dùng vật phẩm liên tiếp, yêu cầu 20 vật phẩm mới
- Bỏ giới hạn một vật phẩm mỗi lượt; chỉ còn bị giới hạn bởi túi vật phẩm và năng lượng. `ENGINE_VERSION` 21, bỏ `turn.itemUsed`, thêm test.
- Yêu cầu Codex (A25): `ui.item_icon_atlas_d` và `ui.item_art_v3` cho 20 vật phẩm mới (xem `docs/assets/CODEX_PROMPT_ITEMS_V3.md`).
- Chế độ đồ họa Tự động/Thấp/Cao cho máy yếu.

## [Unreleased]
### Kỹ năng nhân vật tốn năng lượng (ENGINE_VERSION 19)
- Mỗi nhân vật một mức (năng lượng / hồi chiêu, dùng chung thanh với vật phẩm): Phong 30/4, Vân 30/4, Thạch 40/5, Mộc 40/5, Băng 40/4, Thủy 40/4, Lôi 50/5, Hỏa 60/6. Năng lượng khởi đầu 20 nên cần đá quân để có kỹ năng đầu tiên. Chưa mô phỏng cân bằng.
### Giao diện trận
- Chạm vào một quân trên bàn (không phải nước đi hợp lệ) hiện thẻ hiệu ứng đang dính: tên, mô tả, số lượt còn lại.
- Cảnh cut-in dài 2 giây (chế độ rút gọn 1,2 giây) thay cho 1,65 / 0,7 giây.
- Cut-in kỹ năng chỉ hiện tên kỹ năng (4 từ trên, 2 từ dưới), không mô tả; diễn biến trận cũng chỉ ghi tên. Cut-in phát tiếng vút đúng một lần và hạ nhạc nền trong lúc chiếu.
- Khung diễn biến + chat: không nền, chữ mờ dần lên trên, viền chữ đậm.
### Âm thanh Arcade 16-bit (A24 audio)
- Ghép `audio.music`, `audio.sfx_board`, `audio.sfx_ui`, `audio.sfx_skills` (v2): OGG ưu tiên, MP3 (role `fallback`) dự phòng, mỗi âm chỉ tải một định dạng (`AssetManager.loadFile`, kiểm tra sha256, có cache). Một AudioContext với bus master/nhạc/hiệu ứng; âm tổng hợp cũ chỉ chạy khi clip chưa tải xong hoặc hỏng.
- Nhạc nền: `menu` ở sảnh/phòng, `match` trong trận, `victory` một lần khi thắng; chuyển mờ 0,7 giây, không phát lại khi cùng nhóm màn hình, lặp theo `loopStart/loopEnd` trong manifest, hạ ~40% khi cut-in.
- Đá quân chọn ngẫu nhiên `capture`/`capture_2` (không lặp liên tiếp), combo ×2/×3/×4+ thêm `combo_2/3/4` và hạ tiếng đá. Đẩy lùi, hoán đổi, phản chấn giữ âm tổng hợp. Cut-in kỹ năng/vật phẩm phát đúng một lần; kỹ năng nhân vật có `_charge/_activate/_impact` theo kịch bản cinematic.
- Cài đặt âm lượng chung 80%, nhạc 30%, hiệu ứng 75% + công tắc nhạc/hiệu ứng, lưu `ccn.audio.v1`; chỉnh trong menu tạm dừng và nút ⚙ cạnh nút loa. Schema/contract thêm role `fallback`.
### Giao diện
- Vùng cấm (Mộc): chọn vị trí bằng cách chạm ô trên bàn (chạm xem trước, chạm lại để đặt) thay cho hàng nút làm vỡ bố cục.
- Thanh hành động trên điện thoại tự cao thêm thay vì đè lên thẻ người chơi.
### Hiệu ứng combo đá liên tiếp dùng art Codex (A23)
- Biểu ngữ combo có dải băng 3 mức (`ui.combo_banner`), vụ nổ vàng tại ô quân bị đá theo mức (`vfx.combo_burst`), vệt năng lượng nối hai lần đá (`vfx.combo_trail`), pháo giấy dùng hạt kim tuyến (`vfx.combo_confetti`); thiếu asset thì quay về hiệu ứng vẽ bằng code.
### Thưởng năng lượng khi đá liên tiếp (ENGINE_VERSION 17)
- Trong cùng một lượt (gồm cả lượt tung thêm): quân đá thứ 1/2/3 được 15/25/35, từ quân thứ 4 giữ 35; đá bằng kỹ năng có tính. Bảng ở `balance_config.json`. Chưa mô phỏng cân bằng.
- Từ quân thứ 2 trong lượt: băng rôn Song Cước / Tam Cước / Liên Hoàn Cước, âm thanh tăng dần, tia vàng (tạm dùng `vfx.fx_fortune`), pháo giấy từ quân thứ 3.
### Thẻ lượt và hiệu ứng kỹ năng V4
- Cột phải trong trận thành thẻ lượt: chân dung, kỹ năng của người đang đi (mô tả, hồi chiêu/câm lặng), số quân trong chuồng và về đích, hiệu ứng đang chịu. Diễn biến ở góc dưới trái hiện 10 dòng.
- Ghép A24 của Codex: địa chấn, làn băng, rồng nước và rễ cây phủ trên từng ô vùng cấm.
### Bộ kỹ năng nhân vật V4 (ENGINE_VERSION 16)
- Phong Hành đá được quân ở ô đích của đoạn đi thêm (mỗi lần tối đa một quân); Vạn Mộc Cấm Địa (4 ô, mỗi ô tốn 2 bước); Địa Chấn (đẩy lùi quanh quân, thêm khiên); Băng Vực (giảm 80/50/20% nước đi theo khoảng cách); Thủy Thế (chọn quân địch: Nộ Hải đẩy lùi; chọn quân mình: Thủy Ảnh); Thiên Mệnh (chỉnh một viên xúc xắc tối đa ±2).
- Khiên mất ngay khi đỡ một hiệu ứng bất lợi (đẩy, ngủ, trạng thái, đổi chỗ, hiệu ứng vùng), không đợi hết hạn.
- Sửa: chơi online chọn được mức giảm xúc xắc (giao thức trước đó chặn số âm).
- Nới mốc thời gian smoke test lên 240 giây. Chưa mô phỏng cân bằng. Trận đang dở lưu trước đó bị bỏ khi server khởi động.
- Đăng ký asset `vfx.fx_quake`, `vfx.fx_frost_domain`, `vfx.fx_water_dragon`, `vfx.root_tile` (đang dùng tạm hiệu ứng nguyên tố có sẵn).
### Hỏa Long đá liên tiếp (ENGINE_VERSION 15)
- Lao tới quân được chọn; đá mọi quân đối thủ đá được trên đường (chơi 2 xúc xắc: tầm lao là viên lớn hơn và chỉ đá quân được chọn; quân cách đúng tổng hai viên vẫn lao tới được và đá cả đường). Chưa mô phỏng cân bằng lại. Trận đang dở lưu trước đó bị bỏ khi server khởi động.
### Hiệu ứng trên quân
- Ghép bộ hiệu ứng v2 của Codex (A22/A23): quầng trạng thái, tia sét, vệt lửa/gió/tốc độ, thanh tẩy, phá khiên; bản vẽ bằng code chỉ còn làm dự phòng.
- Quầng duy trì cho Hàn Ấn (băng) và Thủy Ảnh (nước); vệt lửa khi Hỏa Long lao tới, vệt gió khi Phong Hành đi thêm; tia sét nối các quân bị Lôi Chấn lan tới.
- Sửa: huy hiệu Hàn Ấn và Thủy Ảnh hiện dấu "?" vì atlas trạng thái không có khung; nay vẽ bằng code.
### Cut-in riêng từng nhân vật (A21/T520)
- Cảnh tuyệt chiêu dùng tư thế, nền, dải tên và hiệu ứng va chạm riêng của từng nhân vật; thiếu tệp thì về chân dung cũ và hạt vẽ bằng code.
- Tư thế chỉ tải cho nhân vật có trong trận (không nằm trong precache).
- Xóa 25 file asset v1 không còn trong manifest.
- Cut-in có hai lớp tên: tiêu đề 4 chữ Hán Việt (`cinematics.json`) và tên kỹ năng 2 chữ. Đổi tên kỹ năng: Lôi Điện Liên Hoàn → Lôi Chấn, Vùng Cấm → Cấm Địa, Hỏa Long Xung Kích → Hỏa Long.
### Icon kỹ năng
- Ghép `ui.skill_art` v2 (Codex, A20): icon màu cho 8 kỹ năng nhân vật mới (Phong Hành, Phản Chấn, Song Mệnh, Lôi Điện Liên Hoàn, Vùng Cấm, Hàn Ấn, Thủy Ảnh, Hỏa Long Xung Kích). Bỏ phần mượn hình kỹ năng cũ trong `skills.json`. Sửa `SkillIcon` để đọc `presentation.art` (trước đó bỏ qua nên kỹ năng mới hiện icon trắng đen).
### Chỉnh cân bằng vật phẩm (ENGINE_VERSION 14)
- Anti-snowball mạnh hơn (`leadGap` 10, `rareMultiplier` 0.6, `highRarityMultiplier` 0.3) và Pity bớt dày (bảo đảm sau 8 lượt, cooldown 4 vòng, điểm bù sau 4 lượt) theo kết quả mô phỏng `docs/design/ITEM_BALANCE.md`. Trận đang dở lưu trước đó bị bỏ khi server khởi động.
- Sửa: bot chọn hành động mà trạng thái thật từ chối (vd Phong Hành gặp bẫy ẩn) không còn làm trận đứng yên; điều phối trận thay bằng nước an toàn.
### Mô phỏng cân bằng vật phẩm
- Thêm `pnpm --filter @ccn/engine sim:items` (so sánh cùng seed có/không vật phẩm; thử số bằng `CFG=...`). Kết quả vòng 1 ở `docs/design/ITEM_BALANCE.md`: vật phẩm làm người dẫn đầu mạnh hơn khi bot chơi tốt và Pity phát quá nhiều; đã có đề xuất chỉnh số, chưa áp dụng.
### Character Rework V3.0 (8 kỹ năng mới)
- Phong Hành (đi thêm 1–2 ô sau nước thường, không đá/nhặt/về đích), Phản Chấn (khiên bật lùi kẻ đá 2 ô, 2 vòng, hồi 4), Song Mệnh (tung hai kết quả, chọn một: hành động `pick_fate`), Lôi Điện Liên Hoàn (sét lan 3 quân, lùi 3/2/2, khiên ngắt chuỗi), Vùng Cấm (vùng 3 ô công khai, 3 vòng, hồi 4), Hàn Ấn (giảm 2 ô nước đi đầu, 2 lượt, hồi 3), Thủy Ảnh (bị đá thì dịch lùi tối đa 6 ô), Hỏa Long Xung Kích (lao tới đá quân trong tầm xúc xắc). Mọi thông số nằm ở `skills.json`; kỹ năng V2 cũ vẫn còn cho `skillOverrides` và test.
- Kỹ năng chỉ dùng ở lượt chính. Trạng thái mới `frost_mark`, `water_phantom`; khiên chặn một lần.
- Bot biết dùng cả 8 kỹ năng mới và chọn kết quả Song Mệnh; máy chủ tự chọn khi hết giờ.
- Ô vật phẩm đã nhận chuyển sang ô thường ngẫu nhiên khác trong cùng đoạn vòng (vẫn 2 ô mỗi đội).
- Cut-in nhân vật luôn chiếu khi dùng kỹ năng (bỏ chế độ Tối giản; giảm chuyển động mặc định Rút gọn).
- ENGINE_VERSION 13, golden replay tạo lại. Chưa chạy mô phỏng cân bằng V3 theo yêu cầu.
### Icon kỹ năng (A19 `ui.skill_art`) và sửa tooltip túi
- Nút kỹ năng, thẻ chọn nhân vật dùng art `ui.skill_art` (`SkillIcon`); Lôi Kích thử nghiệm chưa có art nên dùng icon cũ.
- Sửa tooltip túi đồ bị cắt ở cột phải: đổi sang `position: fixed` định vị theo ô.
### Tích hợp art vật phẩm (A18 `ui.item_art`) và yêu cầu icon kỹ năng (A19)
- Túi, danh sách vật phẩm người chơi, chọn vật phẩm, cut-in và Guide dùng art `ui.item_art` (128 trong túi, 256 trong tooltip); thiếu asset thì quay về atlas mask cũ.
- Tooltip túi đồ riêng (`.bag-tip`): art lớn, tên, độ hiếm, mô tả, chi phí năng lượng/phím tắt.
- Hiệu ứng trên bàn cờ (`itemfx.ts`): nhặt vật phẩm (`fx/pickup`) và dùng vật phẩm (`fx/active`) kèm art `board/`.
- Dùng vật phẩm bẫy không còn cut-in/hiệu ứng nổi (không lộ vị trí/ý đồ). Bẫy kỹ năng Mộc giữ nguyên.
- Yêu cầu Codex làm lại icon kỹ năng nhân vật cùng phong cách (`ui.skill_art`, `docs/assets/CODEX_PROMPT_SKILL_ART.md`); chưa tích hợp, chờ asset.
### Cân bằng nhân vật V2 (`docs/GAME_BALANCE.md`)
- 8 kỹ năng theo bảng V2: hồi chiêu Phong 3 · Thạch 4 · Vân 4 · Lôi 5 · Mộc 3 · Băng 5 · Thủy 4 · Hỏa 4 (Owner giảm từ 6); **kỹ năng không còn tốn năng lượng** (theo Owner), hồi chiêu khởi đầu 2 lượt chính.
- Phong ±1 (1–6, quyền ra quân/thưởng theo mặt gốc); Lôi tầm 8 ô; Mộc chọn ô (tại chỗ hoặc 1–3 ô sau), lùi 4, 3 vòng, 1 bẫy; Băng không khóa lặp một quân, hết ngủ thì miễn nhiễm một lượt chính; Vân, Thủy không dùng ở lượt thưởng; Hỏa tầm 6; khiên đỡ bẫy rồi mất.
- Không cộng dồn kỹ năng + vật phẩm cùng nhóm hiệu ứng trong một lượt chính. Bẫy hết hạn có sự kiện `trap_expired` (chỉ chủ bẫy thấy).
- Bot: thử từng cách chỉnh của Phong, chọn ô bẫy của Mộc, hạ ngưỡng Hỏa (trước đó không bao giờ dùng).
- Công cụ mô phỏng `packages/engine/test/sim-v2.ts` và báo cáo `docs/balance/BALANCE_REPORT.md`.
### Cảnh tuyệt chiêu
- Cut-in kỹ năng 6 lớp thời gian thực cho 8 nguyên tố (`apps/web/src/cinematic/`, kịch bản ở `cinematics.json`), 3 chế độ (đầy đủ / rút gọn / tối giản), bỏ qua, giảm chuyển động, âm thanh tuyệt chiêu riêng; chữ nằm trong dải chéo, nền tối sau chữ cho đủ tương phản. Chi tiết `docs/design/CINEMATIC_SYSTEM.md`.
### Giao diện
- Thanh năng lượng nhỏ trên thẻ của mọi người chơi; hộp chi tiết người chơi liệt kê vật phẩm kèm mô tả.
### Mở màn công bằng, túi 4 ô, âm cut-in, giao diện
- Lần tung đầu tiên của mỗi người (vòng 1, chưa có quân ra) có 65% (`openingBoostPct` trong `rulesets.json`) được chỉnh thành mặt ra quân: 1 hoặc 6 (1 xúc xắc), đôi hoặc cặp 1-6 (2 xúc xắc). Dùng RNG của trận nên vẫn tái hiện được.
- Túi vật phẩm tối đa 4 ô (`maxSlots`).
- Cut-in kỹ năng/vật phẩm có âm thanh (`sfx.cutin`, `sfx.cutinItem`).
- Thẻ đối thủ nhỏ gọn hơn (cao 76px, khung HUD mỏng, ẩn dòng phụ trên màn hẹp).
- Sửa bàn cờ đôi lúc đổi kích thước: bỏ hàng lưới `tools` rỗng và đặt phần tử phụ vào ô bàn cờ để không tự chiếm hàng.
- Yêu cầu Codex làm icon riêng cho 8 Bùa kỹ năng (`ui.item_icon_atlas_c`, `docs/assets/CODEX_PROMPT_ITEM_ICONS_UNIQUE.md`); hiện 8 bùa còn dùng chung icon `scroll`.
### Năng lượng
- Năng lượng chỉ tăng khi đá được quân đối thủ (+15; ngoài ra còn vật phẩm Bình Năng Lượng). Khởi đầu 20, bỏ hồi mỗi lượt và thưởng xuất chuồng/về đích. Trần 100.
### HUD kính mờ
- Ghép `ui.hud_atlas` (Codex giao): thẻ người chơi (thường/đang tới lượt), khung lượt, khung thanh năng lượng, ô kỹ năng/vật phẩm, nút tròn, khung gợi ý và nhật ký dùng khung 9 lát (`hud.ts` cắt atlas thành biến CSS; chưa nạp được thì giữ giao diện cũ). Chưa dùng `ui.hud_glow_atlas`, `ui.hud_icon_atlas`, và chưa làm Lv., Nhiệm vụ, đồng hồ ván (cần Owner chốt).
### Asset ô vật phẩm
- Ghép asset Codex giao (A15): ô vật phẩm cố định 3D (`base` + `crate`, hộp xoay, hiện/ẩn theo trạng thái ô, bóng tiếp xúc), hiệu ứng nhặt và hồi ô, khung thẻ và huy hiệu độ hiếm trong hộp thoại chọn vật phẩm.
### Hệ vật phẩm công bằng (Phase 1–5, engine)
- Thay hộp ngẫu nhiên bằng 8 ô vật phẩm cố định, đối xứng, chỉ nhặt khi dừng đúng ô bằng xúc xắc; ô hồi sau 2 vòng. Bỏ luật "1 hộp mỗi vùng đội".
- Nhặt ô → chọn 1 trong 3 (draft, 10 giây, hết giờ tự lấy món đầu). Túi 4 ô, tối đa 2 món trùng, 1 huyền thoại; túi đầy thì thay hoặc bỏ qua. Hành động mới `draft_pick`, `draft_timeout`.
- Tiến độ người chơi 0–100, hỗ trợ người thua (4 mức), Pity (điểm bù + draft bảo đảm), giảm món hiếm cho người dẫn đầu và đầu trận, chống tụt hạng cố ý. Thông số ở `item_balance_config.json`. Mô tả: `docs/design/ITEM_SYSTEM.md`.
- Giao diện chọn vật phẩm tối thiểu; bot biết chọn. Chưa mô phỏng cân bằng 10.000 trận. `ENGINE_VERSION` lên 11 (trận đang dở lưu trước đó bị bỏ).
### Vật phẩm
- Hai hộp vật phẩm không bao giờ cùng nằm trong phần vòng của một đội (`zoneOf` trong engine). Đổi cách chọn ô sinh hộp nên `ENGINE_VERSION` lên 5: bản ghi trận có vật phẩm của bản cũ không phát lại được nữa, và trận đang dở lưu trước đó (T505) bị bỏ khi server khởi động.
- Sửa: thanh cuộn dọc ở khu vực nút hành động khi có thêm nút kỹ năng đang hồi (bố cục ngang xếp nút thành một cột).
### Kỹ năng và vật phẩm
- Ghép icon Codex giao: 11 icon vật phẩm (`ui.item_icon_atlas_b`, tìm sau atlas gốc) và 6 icon trạng thái (`ui.status_icon_atlas`). Huy hiệu Chậm, Câm lặng, Miễn khống chế hiện trên đầu quân cùng Khiên và Ngủ; thanh năng lượng dùng icon tia chớp. Chưa tải được atlas thì huy hiệu vẽ bằng code.
- Thêm 10 vật phẩm (Giày Thần Tốc, Dây Trói Chân, Gông Nặng, Khóa Miệng, Áo Giáp Vàng, Bùa Thanh Tẩy, Búa Phá Khiên, Khiên Dày, Sóng Thần, Bình Năng Lượng) dùng trạng thái chậm/câm lặng/miễn khống chế, cleanse, dispel và hồi năng lượng. Vật phẩm có nhóm và độ hiếm, bốc theo trọng số; hướng dẫn trong game hiện nhóm và độ hiếm. Tổng 19 vật phẩm. `ENGINE_VERSION` lên 10.
- Registry trạng thái hiệu ứng (Phase 2 hệ thống kỹ năng V2): `status_effects.json` khai Khiên, Miễn khống chế, Ngủ, Chậm, Câm lặng với xếp chồng, miễn nhiễm, giảm dần khống chế cứng (6 lượt) và trần 2 quân bị khống chế cùng lúc; op mới `status`, `cleanse`, `dispel`; sự kiện `status_*`. Bỏ hệ slot P/Q/W/R khỏi kế hoạch. `ENGINE_VERSION` lên 9.
- Năng lượng kỹ năng (Phase 3 của hệ thống kỹ năng V2): tối đa 100, khởi đầu 30, hồi 10 mỗi lượt, thưởng khi xuất chuồng (5), đá quân (15), về đích (25); mỗi kỹ năng tốn 20. Thông số ở `balance_config.json`. Thanh năng lượng trong trận. `ENGINE_VERSION` lên 8. Thiết kế và lộ trình: `docs/design/SKILL_SYSTEM.md`, `docs/IMPLEMENTATION_ROADMAP.md`.
- Đổi tên kỹ năng sang tiếng Việt rõ nghĩa, bỏ Hán Việt: Thêm Một Điểm, Khiên Đá, Tung Lại, Đẩy Lùi, Bẫy Rễ, Đóng Băng, Đi Ngược, Đổi Chỗ; vật phẩm tương ứng là "Bùa" + tên kỹ năng.
- Gỡ 7 vật phẩm gốc trùng với Phù (chỉ còn Túi Thần Tài); các Phù đổi tên thành "Bùa …" bằng tiếng Việt thuần.
- Thêm 8 vật phẩm "Phù Kỹ Năng": mỗi cái sao chép đúng kỹ năng của một nhân vật để người chơi khác dùng một lần (dữ liệu thuần, dùng lại hiệu ứng hạt của kỹ năng; icon `scroll` chờ Codex). `ENGINE_VERSION` lên 7.
- Hướng dẫn trong game bổ sung cách dùng kỹ năng (hồi chiêu, thời điểm), quy tắc vật phẩm và ghi chú nhật ký.
- Cut-in: Codex đã giao `ui.cutin_frame` và 8 ảnh `character.cNN.cutin` (READY); thẻ cut-in dân gian đã dùng ảnh thật.
- Luật 2 xúc xắc (Owner chốt 18/12/2026): lên chuồng dùng được cả tổng lẫn từng viên ở cả Chuẩn Việt và Nhanh (bỏ `homeBySum` của Chuẩn Việt). `ENGINE_VERSION` lên 6.
- Nhật ký góc trái dưới: dòng dùng kỹ năng (✦) và vật phẩm (◆) có viền màu theo ghế, giữ lại 2 dòng gần nhất dù có nhiều dòng tung xúc xắc/đi quân xen vào.
- Cut-in kỹ năng dạng thẻ dân gian (`ui.cutin_frame` + `character.cNN.cutin`, yêu cầu A12 gửi Codex); chưa có ảnh thì dùng dải màu cũ.
- Băng giới thiệu kỹ năng / vật phẩm có thêm câu kết quả cụ thể ("Quân 2 của An bị đẩy lùi 4 ô", "Xúc xắc 3 thành 4") lấy số thật từ sự kiện; nhật ký ghi cùng câu đó; quân bị ảnh hưởng nảy lên và có sao nhấp nháy. Vật phẩm bí mật vẫn giữ kín.
- Quân đang có khiên hoặc ngủ có huy hiệu nổi trên đầu, khiên kèm số vòng còn lại.
- Nút kỹ năng khi đang hồi hiện mờ kèm số lượt còn lại; bảng chọn nhân vật ghi "Dùng lại sau N lượt".
- Cân bằng (Owner chốt 18/12/2026): Khiên Đá 1 vòng, hồi 3; Đóng Băng hồi 4; Đổi Chỗ đổi chỗ tối đa 12 ô.
- Sửa: rê chuột vào nút không còn làm hiện thanh cuộn ngang (nút không phóng to nữa).
### Khôi phục trận
- Server khởi động lại thì các trận đang chơi được dựng lại từ seed và danh sách hành động (bảng `live_matches`, ghi trễ ≤ 0,4 giây). Người chơi nối lại vào đúng phòng và trận; có 10 giây trước khi máy đi thay. Trận của engine phiên bản khác bị bỏ. Tắt server bằng SIGTERM giữ trận; hủy phòng hoặc kết thúc trận thì xóa.
### Tài liệu API
- Swagger UI tại `/docs` (spec JSON ở `/docs/json`) cho toàn bộ API HTTP, viết trong `apps/server/src/openapi.ts`; test báo lỗi nếu route và spec lệch nhau. Tắt bằng `CCN_DOCS=0`. Phòng và trận chạy qua Socket.IO nên chỉ được nhắc tên sự kiện.
### Triển khai
- Web lên Vercel (`vercel.json`), server lên Render (`deploy/server.Dockerfile`, `render.yaml`), dữ liệu ở Supabase; hướng dẫn trong `docs/DEPLOY.md`. Web nối Socket.IO thẳng máy chủ qua `VITE_SOCKET_URL`; server đọc IP thật khi `CCN_TRUST_PROXY=1`.
### Lưu trữ
- Đặt `DATABASE_URL` thì server lưu người dùng, phiên và lịch sử trận vào Postgres (Supabase), tự tạo bảng và bật RLS; không đặt thì vẫn dùng file JSON. `Store` ghi theo lô nên không chặn lượt chơi.
### Chuyển động
- Nút nảy dẻo khi rê, nhấn và thả; hộp thoại trượt lên có độ nảy; ô nhân vật nhô lên, viền sáng nhấp nháy, dấu chọn bật ra, chân dung và thẻ thông tin hiện lại mỗi lần chọn. Tắt khi máy bật “giảm chuyển động”.
- Tiếng bấm chung cho mọi nút, tiếng riêng khi chọn nhân vật hoặc áo (`apps/web/src/feedback.ts`), theo công tắc âm thanh có sẵn.
### Máy chủ
- Rate limit: giới hạn theo IP cho mọi API (300 lần/phút) và kết nối socket (30/phút); giới hạn theo người dùng cho từng sự kiện socket (tạo phòng, vào phòng, hành động trong trận...). Bộ đếm tự dọn khóa cũ, sửa luôn chỗ bộ đếm đăng nhập cũ phình bộ nhớ.
### Hiệu ứng
- 18 spritesheet hiệu ứng của Codex thay hiệu ứng vẽ bằng code cho kỹ năng, vật phẩm, đá quân và sập bẫy; thiếu ảnh thì vẫn vẽ bằng code.
### Giao diện mới
- Giao diện xanh rêu – kem – vàng cho mọi màn, bố cục riêng cho màn dọc và màn ngang.
- Chơi offline: bốn hàng ghế gọn, chạm để chọn người / máy, nhân vật, màu áo; nút “Bắt đầu trận” luôn ở đáy.
- Sảnh mới: “Chơi nhanh” một chạm, tạo phòng, vào phòng, chơi chung máy, xem nhân vật, hướng dẫn.
- Tủ đồ ngựa và bảng chọn nhân vật có xem trước.
- Phòng chờ dạng thẻ ghế; trò chuyện mở riêng.
- Trong trận: thẻ người chơi gọn (chạm xem chi tiết), khung “Lượt của bạn”, camera lùi vừa đủ để không cắt bàn trên khung hẹp.
- Màn kết quả có bục nhất – nhì – ba; hồ sơ chia ba mục Hồ sơ, Lịch sử, Tài khoản.
- Ghép tranh giao diện của Codex: nền sảnh, icon điều hướng, tranh sảnh, chữ chiến thắng và bục, logo v2. Thiếu tranh thì game vẽ tạm.
### Cân bằng và áo khoác
- Dùng kỹ năng / vật phẩm: băng lớn lướt qua màn hình và hiệu ứng riêng tại quân; đóng băng, đi lùi, sập bẫy, đá quân có dấu hiệu riêng.
- Sửa lỗi bấm "Rời trận" online mà vẫn kẹt ở bàn cờ.
- Quân bị đá không còn làm hai quân thu nhỏ trước khi đá.
- Chọn được màu áo cho quân máy (chơi nhanh, chơi trên máy, phòng online do chủ phòng chọn).
- Quân đi được có mũi tên trên đầu. Chọn màu áo bằng hàng ô màu luôn hiện.
- Biểu cảm dùng chung một lớp nét mặt cho mọi ngựa (`piece.horse.emote_overlay` của Codex).
- Ảo Lửa đổi được quân phía trước trong 14 ô (Dây Thừng giữ 12).
- Màu người chơi theo áo khoác đã chọn: chuồng, đường về đích, huy hiệu, thẻ. Hai người không chọn trùng áo; ghế dùng ngựa mặc định nhường màu nếu trùng.
- Ảo Lửa và Dây Thừng chỉ đổi với quân phía trước trong 12 ô. Rễ Cuốn hồi 3, lùi 6. Đóng Băng hồi 3. Ảo Lửa hồi 6.
- Thẻ người chơi: chân dung nằm trong vòng đồng hồ, chữ không còn bị cắt.
- 10 áo khoác ngựa của Codex đã dùng được.
### Tám nhân vật nguyên tố
- Phong, Thạch, Vân, Lôi, Mộc, Băng, Thủy, Hỏa; bốn kỹ năng mới (gài bẫy, đóng băng, đi lùi, đổi chỗ).
- Chân dung trên thẻ người chơi (chưa có ảnh thì hiện vòng màu). Hủy sprite nhân vật.
### Bàn đồng quê tre nứa
- Ghép asset của Codex: thân bàn, ô, bậc đích, sân chuồng, tâm bàn, vật trang trí góc, nền, xúc xắc, hộp quà, bẫy và bộ icon mới.
- Quân đổi nét mặt khi đá, bị đá, bị đẩy, giẫm bẫy, được thêm lượt, lên chuồng và khi người chơi gửi biểu cảm.
- Bỏ quân ngựa cắt tạm; thiếu asset quân thì dùng hình dựng sẵn.
### Vật phẩm mới (engine v4)
- Đá được quân đối thủ thì tung tiếp (`extraOnCapture` trong luật).
- Dây Thừng, Móng Sắt, Chuông Ngủ, Túi Thần Tài; khai báo trong `items.json`, bot biết dùng.

### Đồ họa
- Bỏ emoji của máy trong giao diện; chưa có atlas thì hiện chữ.
- Asset Contract 1.2: thân bàn dùng texture tới 2048². Yêu cầu Codex làm bàn đồng quê tre nứa và vẽ lại bộ icon.
### Luật mới và chế độ 2 xúc xắc (engine v3)
- "Chuẩn Việt" theo `docs/design/RULES.md`: ra quân bằng 1 hoặc 6 (được thêm lượt), không cản, cặp quân cùng màu không bị đá.
- Chế độ 2 xúc xắc cho cả hai preset: đi từng viên hoặc cộng tổng, ra quân bằng đôi hoặc 1-6, ra đôi được thêm lượt, "Chuẩn Việt" lên chuồng bằng tổng; bản đồ 56 ô.
- Chọn số xúc xắc ở màn chính, chơi trên máy và phòng online; nút chọn viên/tổng khi đi; quân chung ô được xếp lệch.
- Bản ghi trận của engine v2 không phát lại được; golden replay đã tạo lại.
### Áo khoác ngựa
- Chọn 10 màu áo cho ngựa cơ bản ở màn chính, màn chơi trên máy và phòng online; nhớ theo máy, server chỉ nhận mã có trong theme.
- Vòng màu ghế dưới chân quân để hai người cùng màu áo vẫn phân biệt được.
- Sprite áo chỉ tải khi cần (không tải sẵn). Chưa có sprite nào nên mọi lựa chọn ngoài "Mặc định" đang tắt.
- Thêm 10 asset request `piece.horse.courier_*`; `piece.horse.base` đã ghép (`INTEGRATED`).

### Quy trình
- `TASKS.md`: phân công Claude Code / Codex / Owner và chia task M5, M6.
- Đánh dấu `INTEGRATED` cho các asset request đã ghép.

### M4 — Vật phẩm (nội dung tạm, chờ duyệt)
- Hộp vật phẩm trên đường đua, túi 2 món, bốn vật phẩm khai báo bằng JSON, gồm bẫy ẩn.
- Server gửi riêng cho từng người: đối thủ và bot không nhận được bẫy hay túi đồ của người khác.
- Bật/tắt khi chơi offline và trong phòng online. Hộp dùng model `prop.item_box` của Codex.
- Phím I, O dùng vật phẩm.

### Hình ảnh
- Quân cờ dùng ngựa sứ của Codex (cắt tạm từ `assets/source/horse.png`, tô màu theo ghế) cho tới khi có asset `piece.horse.base`; asset READY sẽ tự thay thế.
- Bỏ icon SVG tạm, dùng `ui.app_icon` của Codex.

### M3 — Nhân vật và kỹ năng (nội dung tạm, chờ duyệt)
- Bốn nhân vật Phong, Thạch, May, Sấm với kỹ năng khai báo bằng JSON; bật/tắt khi chơi offline và trong phòng online.
- Bot dùng kỹ năng; công cụ đo cân bằng `pnpm --filter @ccn/engine balance`.
- Phím K dùng kỹ năng.

### Fixed
- Bot Vừa yếu hơn bot Dễ (lỗi từ V1); thứ tự sức mạnh giờ là Dễ < Vừa < Khó.

### M2 — PvE và Local
- Chơi offline: đấu máy và hot-seat 2–4 người, không cần hồ sơ hay server; cài PWA xong tắt mạng vẫn chơi được.
- Bot Khó (Web Worker).
- Gói mới `@ccn/match` (`MatchController`) dùng chung cho server và trình duyệt.
- Phím 1–4 chọn quân.
- Playwright E2E (`pnpm e2e`), thêm vào CI.
- Sửa lỗi: hoạt ảnh dở dang bị bỏ có thể làm hàng đợi treo (rời trận, resync); phím Space trong ô chat bị chặn; mất mạng làm nút đăng ký đứng.

### M1 — Data-driven + asset pipeline
- Gói mới: `@ccn/content` (bản đồ, luật, theme dạng JSON), `@ccn/assets` (AssetManager), `@ccn/protocol` (message).
- Client dùng asset của Codex: bàn, xúc xắc, nền, hiệu ứng đá quân, logo, icon HUD, huy hiệu, icon PWA; hỗ trợ quân sprite tô màu khi `piece.horse.base` sẵn sàng.
- Sửa lỗi có từ V1: màn trận đấu sập khi mở (selector Zustand trả mảng mới).
- Camera mặc định lùi xa để thấy trọn bàn trên màn hình ngang.
- `pnpm test` chạy test của mọi gói.

### Security
- Xúc xắc dùng ChaCha20 với seed 256-bit; trước đây seed dò ngược được từ `seedHash` gửi đầu trận.

### Changed
- Asset Contract v1.1: quân và nhân vật là sprite 2D chibi men sứ (Owner duyệt).
- `ENGINE_VERSION` = 2. Lịch sử trận lưu thêm `engineVersion`, `config`, `seats`; bản ghi cũ không phát lại được.

### Fixed
- `assets:validate` chạy được khi chưa có manifest.

### Added
- Roadmap, task list, tài liệu kiến trúc.
- Shared Asset Contract v1.0, JSON schema, 23 asset request, manifest rỗng.
- `pnpm assets:validate`.
- `replay()`, golden replay test, CI workflow.
- `CLAUDE.md` và `AGENTS.md` quy định vai trò hai agent.

## [0.1.0]
- V1: engine Chuẩn Việt/Nhanh, bot, server phòng online, client 3D PWA.

- Chế độ thử nghiệm: ép xúc xắc (lần tới / cố định, `MatchState.forcedDice` chỉ đặt qua `sandboxEdit`), chọn vật phẩm bằng dropdown chia nhóm có hình. Bảng Hướng dẫn chia vật phẩm theo nhóm chức năng. Màn hình chơi có nút Hướng dẫn (nhân vật, vật phẩm theo nhóm, luật chơi).
- Bẫy Rễ tồn tại lâu hơn 1 vòng: kỹ năng 4 → 5 vòng, Bùa Bẫy Rễ 3 → 4 vòng.
- Vật phẩm dùng lặp lại được (kể cả trùng nhau) miễn đủ năng lượng: bỏ khoá nhóm hiệu ứng cho vật phẩm (vẫn chặn lần dùng vô ích như khiên lên quân đã có khiên); kỹ năng nhân vật giữ nguyên.
- Thêm 4 ô an toàn dùng chung ở 4 góc bàn (cả bàn 48 và 56 ô): không ai bị đá, không đặt bẫy/tường chắn. ENGINE_VERSION 23.
- Băng hút năng lượng từ quân bị làm chậm (6/4/2 theo khoảng cách); Mộc hút 5 khi quân đối thủ dừng trong vùng rễ; Lôi làm chủ quân trúng sét mất 10 năng lượng.
- Phong: đoạn đi thêm được đá, nhặt vật phẩm, về đích; đá ở đoạn thêm không được tung thêm.
- Kho vật phẩm: bấm ô để xem mô tả kèm nút "Dùng" và "Bỏ" (máy tính: ngay trên lưới; điện thoại, tablet: hộp thoại). Thêm hành động `discard_item`. Sửa: online giới hạn ô vật phẩm 0–3 làm 2 ô cuối không dùng được.
- Đổi tên chế độ: Cổ điển (không vật phẩm, nhân vật), Tốc chiến (bật tắt tùy ý), Siêu cấp (luật Cổ điển + vật phẩm, nhân vật).
- Đồng đội 2v2 (offline và online): ghế đối diện một đội, không đá/chặn/trúng kỹ năng nhau, người về hết điều khiển quân đồng đội, điểm đội, đổi ghế trong phòng, bình năng lượng chọn người nhận. "Chơi offline" đổi thành "Chơi với máy".
