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
│  ├─ content/             Pack JSON (packs/): ruleset, map, theme + schema zod; [M3] nhân vật, kỹ năng
│  ├─ protocol/            Kiểu + schema message socket dùng chung server–client
│  └─ assets/              AssetManager, tô màu, khung atlas (không phụ thuộc three/React)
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

**MatchController** (`packages/match`) điều phối lượt, bot, timeout và phát cùng một bộ thông điệp ở mọi chế độ. Online: server bọc nó (`apps/server/src/match.ts`, thêm seed + cam kết SHA-256) và gửi qua Socket.IO. PvE/hot-seat: `apps/web/src/local.ts` chạy nó ngay trong trình duyệt (không đồng hồ lượt, tạm dừng được). Cả hai đổ vào `apps/web/src/feed.ts`, nên màn trận đấu dùng chung. Service worker tải sẵn file theo `precache.json` để chơi được khi mất mạng.

## 4. Game Engine

### 4.1 State
`MatchState` (đã có): `characters`, `cooldowns`, `effects`, `version`, `eventSeq`, `config`, `seats`, `pieces`, `turn`, `ranking`, `rng`, `stats`.

Khi bật vật phẩm: `itemsOn`, `inventory[seat]`, `boxes[]`, `boxDue[]`, `traps[]`, `loot` (RNG riêng).

### 4.2 State machine
Hiện tại:
```
ROLL ──roll──► MOVE ──move──► ROLL (tung 6) | lượt kế | FINISHED
  └── không có nước ──► lượt kế
  Ra mặt thêm lượt lần thứ 3 liên tiếp: vẫn đi nước đó, mất lượt sau khi đi nếu không đá được quân.
  Đá được quân (bất kể lần mấy) đặt chuỗi về 0, xử lý trước giới hạn 3 lần: không mất lượt, được tung tiếp.
```
Đích `[M3–M4]`:
```
TURN_START → PRE_ROLL → ROLL → POST_ROLL → MOVE → RESOLVE → TURN_END
                 │                  │         └─ (CHOOSE_TARGET khi hiệu ứng cần chọn)
                 └─ use_skill/item ─┘
```
Pha nào không có lựa chọn thì engine tự đi qua, để trận không dài thêm.

Action mới: `use_skill`, `use_item`, `choose_target`, `pass`. `legalActions()` là nguồn duy nhất cho UI, bot và server.

### 4.3 Kỹ năng và hiệu ứng
Kỹ năng khai báo trong `packages/content/packs/skills.json`, nhân vật trong `characters.json`:

```json
{
  "id": "skill.khien_men",
  "activation": { "phase": "pre_roll", "cooldownTurns": 2 },
  "target": "own_piece",
  "effects": [{ "op": "shield", "turns": 2 }],
  "ai": { "min": 3 },
  "presentation": { "icon": "shield", "fallback": "🛡️" }
}
```

- Kỹ năng là hành động tùy chọn (`use_skill`) trước hoặc sau khi tung, không thêm pha mới. `pass` chỉ dùng khi không còn quân đi được.
- Một lần mỗi lượt (kể cả lượt thêm do tung 6); hồi theo số lượt của chính mình.
- Op đã có: `modify_die`, `reroll_die`, `shield`, `move_by` (đẩy lùi). Thêm kỹ năng bằng op có sẵn = chỉ sửa JSON; thêm op mới = sửa `skills.ts`, `rules.ts`, test.
- Chưa có trigger bị động (`onLand`, `beforeCapture`…); thêm khi M4 cần, với thứ tự xử lý cố định.
- Bot dùng kỹ năng theo loại op và ngưỡng `ai.min`. Cân bằng đo bằng `pnpm --filter @ccn/engine balance`.

### 4.4 Determinism và replay
Replay = `engineVersion + contentHash + config + seed + actions[]`. Engine đọc bản đồ và luật từ `@ccn/content` (import tĩnh, chỉ đọc); bản ghi lưu `contentHash` và `replay()` từ chối nếu bản đồ đã đổi.

**Xúc xắc:** `RuleConfig.dice` (1 hoặc 2) do `ruleConfig(preset, dice)` ghép từ `rulesets.json` và `two-dice.json`; bản đồ đi theo luật (`mapId`). Nước đi là `{ pieceId, die? }`, bỏ `die` nghĩa là dùng tổng.

**RNG của trận:** keystream ChaCha20, seed 256-bit từ `crypto`, trạng thái `{ key, counter }` nằm trong `MatchState`. `viewFor` không gửi trạng thái này. Client nhận `SHA-256(seed)` đầu trận và seed khi hết trận. `ENGINE_VERSION` phải tăng khi golden replay đổi kết quả. Hộp và vật phẩm dùng RNG `loot` với khóa dẫn xuất riêng, nên bật vật phẩm không đổi chuỗi xúc xắc; trận không vật phẩm phát lại như trước.

### 4.5 Vật phẩm và thông tin ẩn
Vật phẩm khai báo trong `packages/content/packs/items.json`, dùng chung bộ op với kỹ năng, thêm `place_trap`. Hành động `use_item`. Khi quân dừng trên đường vòng, engine xử lý theo thứ tự cố định: đá → nhặt hộp → bẫy.

Bí mật gồm bẫy, túi đồ người khác và hai RNG. Ba lớp lọc trong `view.ts`:
- `viewFor(state, viewer)`: trạng thái gửi cho client.
- `filterEvents(events, viewer)`: giữ nguyên số lượng và `seq`; sự kiện không được biết đổi thành `hidden`.
- `redactFor(state, seat)`: trạng thái đưa cho bot.

`MatchController.emit(event, payload, perViewer?)`: khi có `perViewer`, host phải gửi riêng từng người. Server gửi theo user; offline lấy theo ghế đang xem. Thêm dữ liệu mới vào state hoặc event phải xét nó có cần lọc không; `apps/server/test/smoke.ts` kiểm tra qua socket thật.

## 5. AI Opponent
Easy: ưu tiên theo loại nước. Medium: cùng khung ưu tiên của quân đua, ước lượng nguy hiểm sơ sài, 10% ngẫu hứng. Hard: trừ nguy cơ bị đá ở lượt tới (tính đúng luật cho từng đối thủ × 6 mặt), chạy trong Web Worker khi chơi local. Bot không đọc trạng thái RNG. Số đo (1 bot gặp 3, công bằng = 25%; Chuẩn Việt/Nhanh): Medium gặp Easy 28%/31%, Hard gặp Medium 31%/33%. `[M3–M4]` bot chấm điểm cả `use_skill`/`use_item` qua `legalActions()`, với trọng số khai báo trong content.

## 6. Networking

Đã có: ack cho mọi lệnh, `seq` chống trùng, `expectedVersion`, snapshot + resync, grace period, bot giữ chỗ, timeout.

- Schema message và kiểu `RoomView`, `MatchMeta`, `TurnInfo` nằm trong `packages/protocol`.
- `[M5]` `protocolVersion` khi bắt tay; rate limit cho `game:action`; khôi phục trận sau khi server khởi động lại từ action log.

## 7. Frontend

- React: màn hình, HUD, modal. Zustand: state phía client.
- `Board3D`: chỉ vẽ; bàn và đạo cụ là GLB, quân là sprite billboard. Nhận `mapId` từ trận; màu ghế và Asset ID lấy từ theme.
- `playback.ts`: hàng đợi event → hoạt ảnh. `[M3]` thêm bảng `event/op → presenter` để VFX của kỹ năng mới không cần sửa switch.
- UI/UX: mobile-first, chạm tối thiểu 44px, phân biệt ghế bằng **màu + họa tiết**, có tua nhanh, tôn trọng `prefers-reduced-motion`.

## 8. Backend và Database

`Store` là ranh giới duy nhất với lưu trữ: bản sao trong RAM (đọc đồng bộ) và ghi theo lô, trễ ~0,4 giây, xuống một `Persistence` (`apps/server/src/persistence.ts`). Chọn theo môi trường:

| Điều kiện | Nơi lưu |
|---|---|
| có `DATABASE_URL` | Postgres (Supabase), dùng `pg`, tự tạo bảng khi khởi động |
| không có | tệp JSON `apps/server/data/db.json` |
| `CCN_PERSIST=0` | chỉ RAM (test) |

**Supabase:** lấy chuỗi kết nối ở Project Settings → Database → Connection string, chọn *Session pooler* (cổng 5432). Đặt vào biến môi trường `DATABASE_URL`, không commit. Khi khởi động server tạo bảng và bật RLS không có policy, nên khóa `anon`/`authenticated` của Supabase không đọc được dữ liệu; chỉ server (vai trò chủ) truy cập.

| Bảng | Nội dung chính |
|---|---|
| `users` | publicId, displayName, recovery/password hash, stats |
| `sessions` | refresh hash, thiết bị, thu hồi (chỉ nạp phiên chưa thu hồi) |
| `live_matches` | trận đang chơi: seed, botSeed, hành động, ghế, phòng; xóa khi trận kết thúc hoặc phòng bị hủy |
| `history` | một trận: `data` jsonb gồm seed, engineVersion, contentHash, ranking, người chơi, `actions`; RAM giữ 2000 trận gần nhất |

Sửa một hàng xong phải gọi `touchUser(u)` / `touchSession(s)`; không gọi thì thay đổi chỉ nằm trong RAM. Sau restart, `Lobby.restoreLive()` dựng lại trận bằng cách phát lại hành động từ seed (engine thuần và xác định); người chơi ở trạng thái offline cho đến khi nối lại.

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

## Bản đồ (cảnh chơi)

Hai khái niệm tách nhau: `MapDef` (`mapId`) là đường đi và ô, engine dùng; `ArenaDef` (`arena`) là hình, engine không biết tới.
Người tạo trận chọn `arena`; server kiểm tra id rồi gửi cho mọi máy trong `MatchMeta`. Id lạ hoặc thiếu thì về mặc định.

Thêm bản đồ mới:

1. Đặt yêu cầu asset với ID riêng, ghép khi `READY`.
2. Tạo `packages/content/packs/arena.<id>.json`: `id`, `name`, `assets` (chỉ khai phần khác theme gốc), `scene` tùy chọn (ba lớp nền, ánh sáng, đốm sáng, `hideCorners`).
3. Thêm vào danh sách `ARENAS` trong `packages/content/src/index.ts`. Màn thiết lập và phòng online tự hiện, ảnh xem trước ghép sẵn từ ba lớp nền.
