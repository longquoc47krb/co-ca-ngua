# Kiến trúc hệ thống — Cờ Cá Ngựa chiến thuật

Tài liệu này mô tả **hiện trạng** (V1) và **đích đến**. Phần chưa làm được đánh dấu `[M#]` theo [ROADMAP](../ROADMAP.md).

## 1. Nguyên tắc

1. **Server là nguồn sự thật** ở chế độ online. Client chỉ gửi ý định (`Action`), không gửi kết quả.
2. **Engine deterministic và thuần**: `apply(state, action) → { state, events }`. Không I/O, không đồng hồ, không `Math.random`.
3. **Data-driven**: luật, bản đồ, nhân vật, kỹ năng, vật phẩm là dữ liệu trong `content`. Engine chỉ biết *loại hiệu ứng*, không biết tên nhân vật hay vật phẩm.
4. **Ba lớp tách rời**: Logic (engine) → Networking (protocol, server) → Rendering (web). Engine không import gì từ hai lớp kia.
5. **Asset chỉ được gọi bằng Asset ID** ([Asset Contract](assets/ASSET_CONTRACT.md)). Engine và content không biết tên file.

## 2. Cấu trúc repository

```
co-ca-ngua/
├─ apps/
│  ├─ web/                 React + three.js (PWA)
│  └─ server/              Fastify + Socket.IO
├─ packages/
│  ├─ engine/              Rules, state machine, bot, RNG
│  ├─ content/      [M1]   Pack JSON: ruleset, map, character, skill, item, theme + schema zod
│  ├─ protocol/     [M1]   Kiểu + schema message socket/REST dùng chung server–client
│  └─ assets/       [M1]   Asset Manager (không phụ thuộc three/React ở phần lõi)
├─ assets/                 CHỈ CODEX GHI
│  ├─ source/              File gốc (.blend, .psd, …)
│  └─ runtime/             File đã xuất, game nạp từ đây
├─ docs/
│  ├─ ARCHITECTURE.md
│  └─ assets/              Contract, requests, manifest, schema
├─ scripts/                Công cụ dùng chung (validate assets)
├─ ROADMAP.md  TASKS.md  CHANGELOG.md  CLAUDE.md  AGENTS.md
```

Lưu ý: `.gitignore` đang bỏ qua mọi thư mục tên `data` và `dist`, nên không đặt nội dung game hoặc asset vào hai tên này.

## 3. Luồng phụ thuộc

```
content ──► engine ◄── bot
              ▲
   protocol ──┤
              ├── server (MatchRuntime, Lobby, Store)
              └── web ── MatchController ─┬─ LocalController  (PvE, hot-seat) [M2]
                          │               └─ RemoteController (online)
                          └── Renderer ── AssetManager ── assets/runtime
```

**MatchController** `[M2]` là điểm mấu chốt cho PvE/Local/Online: UI chỉ nhận `PlayerView + events` và gửi `Action`. `LocalController` chạy engine ngay trong trình duyệt; `RemoteController` bọc Socket.IO. Màn trận đấu không cần biết đang ở chế độ nào. Phần điều phối lượt/bot/timeout đang nằm trong `apps/server/src/match.ts` sẽ được tách phần thuần để hai bên dùng chung.

## 4. Game Engine

### 4.1 State
`MatchState` (đã có): `version`, `eventSeq`, `config`, `seats`, `pieces`, `turn`, `ranking`, `rng`, `stats`.

Mở rộng `[M3]`: `engineVersion`, `contentHash`, `characters[seat]`, `effects[]` (hiệu ứng đang tồn tại), `inventory[seat]` `[M4]`, `boardObjects[]` `[M4]`, `cooldowns`.

### 4.2 State machine
Hiện tại:
```
ROLL ──roll──► MOVE ──move──► ROLL (tung 6) | lượt kế | FINISHED
  └── không có nước / 6 ba lần ──► lượt kế
```
Đích `[M3–M4]`:
```
TURN_START → PRE_ROLL → ROLL → POST_ROLL → MOVE → RESOLVE → TURN_END
                 │                  │         └─ (CHOOSE_TARGET khi hiệu ứng cần chọn)
                 └─ use_skill/item ─┘
```
Pha nào không có lựa chọn thì engine tự đi qua, để trận không dài thêm.

Action mới: `use_skill`, `use_item`, `choose_target`, `pass`. `legalActions()` là nguồn duy nhất cho UI, bot và server.

### 4.3 Effect Engine `[M3]`
Kỹ năng và vật phẩm đều biên dịch về cùng một mô hình:

```json
{
  "id": "skill.sample_reroll",
  "activation": { "type": "active", "phase": "POST_ROLL", "cooldownTurns": 3 },
  "target": { "type": "self" },
  "effects": [{ "op": "reroll_die" }],
  "presentation": { "icon": "ui.skill_icon_atlas#reroll", "vfx": "vfx.skill_cast" }
}
```

(Ví dụ minh họa định dạng, chưa phải thiết kế đã duyệt.)

- **Trigger:** `onTurnStart`, `beforeRoll`, `afterRoll`, `beforeMove`, `onPass`, `onLand`, `beforeCapture`, `afterCapture`, `onEnterHome`, `onTurnEnd`.
- **Op** (tập đóng, có test riêng): `modify_die`, `reroll_die`, `move_by`, `send_to_yard`, `shield`, `ignore_blocking`, `place_object`, `grant_item`, `skip_turn`, …
- **Thứ tự xử lý cố định:** priority → khoảng cách ghế tính từ người đang đi → id thực thể hiệu ứng. Giới hạn độ sâu chuỗi trigger để không lặp vô hạn.
- Thêm kỹ năng mới bằng op có sẵn = chỉ sửa JSON. Thêm op mới = sửa engine + test.
- Engine phát `events` mô tả điều đã xảy ra; `presentation` chỉ dành cho client.

### 4.4 Determinism và replay
Replay = `engineVersion + contentHash + config + seed + actions[]`. Engine nhận content qua tham số (không đọc registry toàn cục).

**Lỗ hổng cần sửa ở M0:** seed hiện là số < 2³¹, còn `seedHash` gửi cho client ngay đầu trận là SHA-256 của seed không có salt. Có thể thử hết 2³¹ giá trị để tìm seed rồi đoán trước mọi lần tung. RNG 32-bit (mulberry32) cũng có thể bị dò từ chuỗi xúc xắc đã thấy. Hướng sửa: seed 128-bit từ `crypto`, PRNG có trạng thái 128-bit vẫn thuần và nằm trong state, commit dạng `SHA-256(seed)`, công bố seed khi hết trận. Khi có ô/hộp ngẫu nhiên, mỗi nguồn (dice, loot) dùng một luồng RNG riêng.

### 4.5 Thông tin ẩn `[M4]`
`viewFor(state, seat)` phải lọc bẫy ẩn và túi đồ đối thủ; **events cũng phải lọc theo người xem** (hiện server phát chung cho cả phòng). Bot chỉ được đọc `viewFor` của ghế nó, không đọc state đầy đủ.

## 5. AI Opponent
Hiện có Easy (ưu tiên theo loại nước) và Medium (tham lam 1 bước). `[M2]` thêm Hard (expectimax nông trên phân phối xúc xắc), chạy trong Web Worker khi chơi local. `[M3–M4]` bot chấm điểm cả `use_skill`/`use_item` qua `legalActions()`, với trọng số khai báo trong content.

## 6. Networking

Đã có: ack cho mọi lệnh, `seq` chống trùng, `expectedVersion`, snapshot + resync, grace period, bot giữ chỗ, timeout.

- `[M1]` Đưa schema message vào `packages/protocol` (hiện kiểu `RoomView`, `MatchMeta`, `TurnInfo` được khai lại tay ở client).
- `[M5]` `protocolVersion` khi bắt tay; rate limit cho `game:action`; khôi phục trận sau khi server khởi động lại từ action log.

## 7. Frontend

- React: màn hình, HUD, modal. Zustand: state phía client.
- `Board3D`: chỉ vẽ. `[M1]` nhận `MapDef` + theme từ ngoài thay vì tự gọi `getMap('san-dinh')`; màu ghế chuyển vào theme.
- `playback.ts`: hàng đợi event → hoạt ảnh. `[M3]` thêm bảng `event/op → presenter` để VFX của kỹ năng mới không cần sửa switch.
- UI/UX: mobile-first, chạm tối thiểu 44px, phân biệt ghế bằng **màu + họa tiết**, có tua nhanh, tôn trọng `prefers-reduced-motion`.

## 8. Backend và Database

`Store` (file JSON) là ranh giới duy nhất với lưu trữ. `[M5]` thay bằng PostgreSQL với cùng interface (chuyển sang async):

| Bảng | Nội dung chính |
|---|---|
| `users` | publicId, displayName, recovery/password hash, stats |
| `sessions` | refresh hash, thiết bị, thu hồi |
| `matches` | ruleset, map, seed, engineVersion, contentHash, ranking |
| `match_players` | match, seat, user, bot, character |
| `match_actions` | match, thứ tự, seat, action |

Redis chỉ thêm khi cần chạy nhiều tiến trình; MVP một tiến trình.

## 9. Kiểm thử

| Tầng | Công cụ | Nội dung |
|---|---|---|
| Unit | Vitest | luật, từng op hiệu ứng, Asset Manager |
| Property/sim | `test/simulate.ts` | không kẹt, không hai quân chung ô, cân bằng theo ghế/nhân vật |
| Replay | Vitest `[M0]` | golden replay: cùng input → cùng state |
| Integration | `server/test/smoke.ts` | phòng, chơi trọn trận, reconnect |
| E2E | Playwright `[M2]` | chơi một trận PvE trên trình duyệt |
| Asset | `scripts/validate-assets.mjs` | contract, hash, budget |
