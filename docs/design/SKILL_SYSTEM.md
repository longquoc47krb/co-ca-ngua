# Hệ thống kỹ năng, năng lượng và vật phẩm (V2)

Bắt đầu 18/12/2026 theo đề bài "kỹ năng kiểu MOBA" của Owner. Tài liệu này ghi kết quả audit, quyết định kiến trúc và những gì đã/chưa làm. Lộ trình ở `IMPLEMENTATION_ROADMAP.md`.

## Quyết định của Owner (18/12/2026)

- **Nhân vật:** giữ 8 nhân vật hiện có, mỗi người một kỹ năng như hiện nay. **Không dùng hệ slot P/Q/W/R** (Owner chốt 18/12/2026); số kỹ năng mỗi nhân vật và 4 nhân vật mới để quyết sau.
- **Tài nguyên:** Energy cộng hồi chiêu theo lượt, thông số ở `packages/content/packs/balance_config.json`, không hard-code.
- **Vật phẩm:** giữ 9 vật phẩm hiện có (Túi Thần Tài và 8 Bùa), nâng thành hệ có nhóm và độ hiếm, thêm khoảng 21 vật phẩm khác cơ chế để đủ 30.
- **Đợt đầu:** Phase 1–3 (audit, engine, Energy và lượt). Chưa đổi roster.

## Phase 1: audit engine hiện tại

| Thành phần | Hiện trạng | Hệ quả khi mở rộng |
|---|---|---|
| Luật, bàn, xúc xắc | `rules.ts`, deterministic, RNG có seed, cấu hình luật theo preset | Giữ nguyên. Mọi cơ chế mới đi qua dữ liệu. |
| Kỹ năng | `SkillDef` một kỹ năng mỗi nhân vật, `effects[]` là danh sách `op` dạng union kiểm bằng zod | Thêm `op` mới = thêm vào union, `applyEffects`, `usable()` (lọc mục tiêu) và `describe.ts`. |
| Trạng thái | `Effect { kind: 'shield' \| 'sleep'; pieceId; turns }`, xử lý rải rác ở `advanceTurn` | Cần một registry trạng thái (xếp chồng, miễn nhiễm, giảm dần) trước khi thêm CC mới. |
| Pha lượt | Chỉ có `ROLL` và `MOVE`; kỹ năng có `pre_roll`/`post_roll` | 12 pha của đề bài chưa có. Xem "Ánh xạ pha lượt". |
| Hồi chiêu | `cooldowns[seat]` một số cho một kỹ năng | Giữ một kỹ năng mỗi nhân vật; nếu sau này có nhiều kỹ năng thì theo từng kỹ năng. |
| Vật phẩm | `ItemDef = AbilityDef`, túi 2, hộp ở ô đường vòng, một vật phẩm mỗi lượt | Chưa có nhóm/độ hiếm. |
| Thông tin ẩn | `view.ts` che túi đồ, bẫy, mục tiêu bẫy của người khác | Mọi trạng thái ẩn mới (ẩn thân…) phải đi qua `view.ts`. |
| Server | server-authoritative, `MatchController` phát `game:turn` riêng từng người | Năng lượng công khai nên đi thẳng vào `TurnInfo`. |
| Bot | `bot.ts` chấm điểm theo `ai.min`, không nhìn trộm RNG | Cần thêm tính toán Energy khi có thêm kỹ năng. |

Không phát hiện chỗ nào buộc phải viết lại. Kiến trúc đã data-driven, nên các module đề xuất (SkillRegistry, EffectEngine…) được ánh xạ vào mã hiện có thay vì tạo mới song song:

| Module đề xuất | Chỗ hiện có / dự kiến |
|---|---|
| SkillRegistry, ItemManager | `SKILLS`, `ITEMS` trong `@ccn/content` (đã validate bằng zod) |
| SkillValidator, TargetingSystem | `usable()` trong `skills.ts` |
| EffectEngine | `applyEffects` trong `rules.ts` |
| StatusEffectManager | `status.ts` + `status_effects.json` (đã làm) |
| EnergyManager | `gainEnergy` + `state.energy` (đã làm) |
| CooldownManager | `state.cooldowns` (một kỹ năng mỗi nhân vật) |
| TurnManager, ReactionSystem, EventBus | **chưa có** (Phase 3 tiếp theo) |
| CombatResolver, BoardValidator | `victimsAt`, `canStop`, `targetFor` trong `rules.ts` |
| BalanceConfig | `balance_config.json` (đã làm) |
| AIController | `bot.ts` |

## Đã làm (Phase 3, phần Energy)

Cấu hình `balance_config.json`:

| Tham số | Giá trị | Ghi chú |
|---|---|---|
| `energy.max` | 100 | trần |
| `energy.start` | 20 | đủ dùng đúng một lần kỹ năng đầu trận |
| `energy.perTurn` | 0 | không tự hồi (chủ sở hữu chốt: chỉ tăng khi đá quân) |
| `energy.gain.spawn` | 0 | xuất chuồng |
| `energy.gain.capture` | 15 | đá quân đối thủ |
| `energy.gain.goal` | 0 | đưa quân vào chuồng đích |

- Mỗi kỹ năng có `activation.energyCost` (hiện 20 cho cả 8 kỹ năng, đúng dải 15–25 của đề bài). Hồi chiêu giữ giá trị Owner đã chốt (3 đến 8 lượt).
- Dùng kỹ năng cần đủ năng lượng **và** hết hồi chiêu. Vật phẩm không tốn năng lượng (độc lập với kỹ năng).
- Năng lượng công khai (đối thủ thấy), nằm trong `MatchState.energy`, `TurnInfo.energy` và sự kiện `energy`.
- UI: thanh năng lượng ⚡ ở khu hành động, nút kỹ năng mờ kèm lý do "thiếu năng lượng (x/y)" hoặc "chờ N lượt".
- `ENGINE_VERSION` lên 8.

## Đã làm (Phase 2): registry trạng thái hiệu ứng

Trạng thái khai ở `packages/content/packs/status_effects.json`, xử lý ở `packages/engine/src/status.ts` (không biết tên kỹ năng cụ thể). Khiên và Ngủ cũ đã chuyển sang dùng registry, hành vi và sự kiện cũ (`shielded`, `slept`, `woke`, `shield_ended`) giữ nguyên. `ENGINE_VERSION` lên 9.

| Trạng thái | Loại | Phạm vi | Xếp chồng | Khống chế cứng | Bị chặn bởi | Gỡ bằng | Hết hạn |
|---|---|---|---|---|---|---|---|
| Khiên (`shield`) | có lợi | quân | làm mới | không | — | Dispel | đầu lượt chủ |
| Miễn khống chế (`cc_immunity`) | có lợi | quân | làm mới | không | — | Dispel | đầu lượt chủ |
| Ngủ (`sleep`) | bất lợi | quân | làm mới | có | Khiên, Miễn khống chế | Cleanse | cuối lượt chủ |
| Chậm (`slow`) | bất lợi | quân | cộng dồn tới 2 | không | Miễn khống chế | Cleanse | cuối lượt chủ |
| Câm lặng (`silence`) | bất lợi | chủ quân | làm mới | có | Miễn khống chế | Cleanse | cuối lượt chủ |

**Thứ tự xử lý khi áp một trạng thái** (`blockReason` rồi `applyStatus`):
1. Quân đang có trạng thái trong `blockedBy` thì bị chặn (`immune`).
2. Khống chế cứng: nếu ghế đó vừa bị khống chế cứng trong `drWindowTurns` (6) lượt thì bị chặn (`dr`, giảm dần).
3. Khống chế cứng: nếu ghế đã có `maxHardCcPerSeat` (2) quân bị khống chế cứng cùng lúc thì bị chặn (`cap`), nên không bao giờ khóa hết quân của một người.
4. Còn lại: áp mới, hoặc xếp chồng theo `stacking` (làm mới lấy hạn dài hơn; cộng dồn tăng mức tới `maxAmount`).

**Tác dụng:** Chậm trừ vào số bước mỗi nước (ít nhất còn 1, không ảnh hưởng ra quân và đi lùi). Câm lặng khóa kỹ năng của chủ quân (vật phẩm vẫn dùng được), gắn theo ghế nên không mất khi quân neo bị đá hoặc về đích.

**Op mới trong dữ liệu kỹ năng/vật phẩm:** `status` (gắn trạng thái bất kỳ trong registry), `cleanse` (chủ gỡ hiệu ứng bất lợi), `dispel` (gỡ hiệu ứng có lợi của đối thủ). Thêm một trạng thái hay kỹ năng dùng chúng chỉ cần sửa JSON.

**Sự kiện mới:** `status_applied`, `status_ended`, `status_blocked` (kèm lý do). Giao thức: `TurnInfo.statuses` liệt kê trạng thái ngoài khiên/ngủ.

**Chưa có hook:** Root, Disarm, Spell Shield, Reflect, Stealth, Stasis… trong đề bài. Mỗi cái cần thêm một dòng registry cộng một điểm móc trong engine, làm khi có kỹ năng dùng tới.

**Giao diện:** log trận ghi áp/chặn trạng thái. Huy hiệu trên quân cho Chậm/Câm lặng/Miễn khống chế chưa có (Phase 5, cần icon từ Codex).

## Ánh xạ pha lượt (đề xuất, chưa làm)

Engine có hai pha thật (`ROLL`, `MOVE`). Thay vì viết lại thành máy trạng thái 12 pha, các pha của đề bài là **điểm móc (hook)** nằm trong hai pha đó:

| Pha đề bài | Điểm móc dự kiến |
|---|---|
| TURN_START, ENERGY_RECOVERY | `advanceTurn` (đã có hồi năng lượng và hồi chiêu) |
| PRE_ROLL, DICE_ROLL, POST_ROLL | pha `ROLL` / ngay sau `rolled` (đã có `pre_roll`, `post_roll`) |
| SELECT_PIECE, PRE_MOVE | pha `MOVE` trước khi chọn nước |
| MOVE, COLLISION | `apply` nhánh `move`, `victimsAt` |
| REACTION | **mới**: kỹ năng phản ứng tự kích hoạt, không chờ xác nhận để không kéo dài trận |
| POST_MOVE, TURN_END | cuối `apply` nhánh `move` và `endRoll` |

Kỹ năng phản ứng sẽ là trigger khai báo trong dữ liệu (`ON_BEFORE_CAPTURED`, `ON_CAPTURED`…), tự kích hoạt theo thứ tự ưu tiên cố định để đảm bảo deterministic và phát lại được.

## Chưa làm (các phase sau)

- Các trạng thái còn lại của đề bài (Root, Disarm, Spell Shield, Reflect, Stealth, Stasis…) và phản đòn.
- Thêm kỹ năng và nhân vật mới (không dùng slot P/Q/W/R), các lớp nhân vật, đặc tả sprite/VFX.
- Hệ vật phẩm 30 món có nhóm và độ hiếm.
- Reaction/EventBus và các trigger.
- UI: HUD đầy đủ, xem trước phạm vi, nút xác nhận/hủy, Ultimate cut-in.
- AI: tính Energy, combo, cấp Easy/Normal/Hard cho kỹ năng mới.
- Giao thức server: đã gửi `energy` trong `TurnInfo`; còn trùng request, reconnect và replay cho kỹ năng mới.
- Báo cáo cân bằng quy mô lớn (`BALANCE_REPORT.md`).

## Nguyên tắc cân bằng phải giữ (từ đề bài)

Không khóa toàn bộ quân của một người liên tục; khống chế mạnh phải hồi lâu hoặc tốn nhiều năng lượng; khống chế liên tiếp bị giảm dần; không cộng dồn vô hạn di chuyển; dịch chuyển không được bỏ qua điều kiện về đích; không vòng lặp lượt vô hạn; hồi sinh không vượt số quân quy định; mọi kỹ năng mạnh đều có cách khắc chế; người dẫn đầu không nhận lợi thế tích lũy quá lớn.
