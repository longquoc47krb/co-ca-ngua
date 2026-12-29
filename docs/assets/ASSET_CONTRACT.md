# Shared Asset Contract v1.2

Thỏa thuận giữa **Claude Code** (game) và **Codex** (asset). Đổi contract = sửa file này, tăng `contractVersion` trong hai file JSON và ghi vào CHANGELOG.

## 1. Quyền ghi

| Đường dẫn | Ghi | Đọc |
|---|---|---|
| `docs/assets/ASSET_REQUESTS.json` | Claude Code | Codex |
| `docs/assets/ASSET_MANIFEST.json` | Codex | Claude Code |
| `assets/source/**`, `assets/runtime/**` | Codex | Claude Code |
| `docs/assets/ASSET_CONTRACT.md`, `docs/assets/schema/**` | Claude Code (Owner duyệt) | cả hai |
| `apps/**`, `packages/**`, `scripts/**` | Claude Code | — |

Mỗi file JSON chỉ có một bên ghi để tránh xung đột. Placeholder do Claude tạo nằm trong code, **không** đặt vào `assets/`.

## 2. Asset ID

- Dạng `category.name[.variant]`, chữ thường, `[a-z0-9_]`, ngăn bằng dấu chấm. Ví dụ `piece.horse.base`.
- Category: `board`, `piece`, `character`, `prop`, `ui`, `vfx`, `background`, `audio`.
- Phần tử trong atlas: `asset_id#frame`, ví dụ `ui.icon_atlas#dice`.
- ID không đổi và không tái sử dụng. Nâng cấp hình ảnh = tăng `version`.

## 3. Vòng đời

**Request** (`status` trong REQUESTS, Claude cập nhật):

| Status | Nghĩa |
|---|---|
| `DRAFT` | Chờ Owner quyết định thiết kế. **Codex chưa làm.** |
| `REQUESTED` | Codex được làm. |
| `INTEGRATED` | Đã ghép vào game và qua kiểm thử. |
| `CANCELLED` | Bỏ. |

**Manifest** (`status`, Codex cập nhật): `WIP` → `READY` (xong, qua validate) → `APPROVED` (Owner duyệt) → `DEPRECATED`.

Game **chỉ nạp `READY` và `APPROVED`**. Còn lại dùng placeholder.

Nếu request không làm được hoặc thiếu thông tin, Codex tạo entry `status: "WIP"` với `files: []` và ghi vấn đề vào `notes`.

## 4. Manifest entry

```json
{
  "id": "ui.app_icon",
  "version": 1,
  "status": "READY",
  "type": "image",
  "files": [
    { "role": "main", "path": "ui/app_icon/v1/app_icon_512.png", "bytes": 48213, "sha256": "<64 hex>" }
  ],
  "meta": { "width": 512, "height": 512 },
  "updatedAt": "2026-12-17",
  "notes": ""
}
```

- `path` tương đối từ `assets/runtime/`, dạng `category/name[_variant]/v<version>/file`.
- `type`: `image`, `atlas`, `spritesheet`, `model`, `audio`.
- `role`: `main`, `atlas_data`, `tint_mask`, `source_preview`, `fallback` (định dạng âm thanh dự phòng, ví dụ MP3 cho OGG).
- File đã phát hành không bị sửa tại chỗ: tạo thư mục `v<n+1>` rồi cập nhật manifest.

## 5. Quy cách kỹ thuật

**Ảnh 2D:** PNG-32 hoặc WebP, sRGB, alpha không premultiply, padding ≥ 2px trong atlas. Atlas tối đa 2048×2048.

**Cut-in kỹ năng (`ui.cutin_frame`, `character.*.cutin`):** băng lướt ngang màn hình khi ai đó dùng kỹ năng. Game ghép hai lớp: khung (`ui.cutin_frame`, 2048×512, tỉ lệ 4:1) rồi ảnh nhân vật (`character.cNN.cutin`, 768×768) chồng lên bên trái. Mọi vị trí tính theo tỉ lệ của khung:

| Vùng | x | y | Ghi chú |
|---|---|---|---|
| Nhân vật | 0 – 0.34 | đáy ảnh sát đáy khung; cao 1.5× khung, trồi lên khỏi mép trên | đáy ảnh nhân vật cắt phẳng |
| Chữ | 0.36 – 0.93 | 0.14 – 0.86 | phẳng, tối; game điền tên kỹ năng và câu mô tả bằng chữ trắng |

Khung và ảnh nhân vật không chứa chữ. Cả hai nền trong suốt. Thiếu một trong hai thì game vẽ băng tạm bằng CSS.

**Icon vật phẩm bổ sung và icon trạng thái (`ui.item_icon_atlas_b`, `ui.status_icon_atlas`):** cùng quy cách với `ui.item_icon_atlas`: atlas PNG kèm JSON, ô 256×256, hình đặc một màu trắng làm mask (code tô màu), nền trong suốt, đọc được ở 20px. Tên frame (JSON `frames`) là tên icon mà dữ liệu tham chiếu (`presentation.icon` trong `items.json`, tên trạng thái trong `status_effects.json`). Game tìm `presentation.icon` ở `ui.item_icon_atlas` rồi `ui.item_icon_atlas_b`; thiếu frame thì dùng `fallback`.

**Atlas data:** JSON
```json
{ "frames": { "dice": { "x": 0, "y": 0, "w": 128, "h": 128 } } }
```

**Spritesheet:** lưới đều; `meta` gồm `frameWidth`, `frameHeight`, `frames`, `fps`, `loop`.

**Sprite quân cờ (`piece.*`, `character.*.sprite`):** billboard luôn quay về camera. Một hướng nhìn 3/4 quay phải; code lật ngang khi đi sang trái. Canvas 512×512, `anchor` [0.5, 0.875]. Hai file cùng kích thước: `main` (PNG RGBA) và `tint_mask` (trắng = vùng tô). Trong `main`, vùng tô là xám trung tính sáng; game nhân màu ghế vào vùng đó. Không bake bóng đổ (code vẽ). Nhún, nhảy, bị đá, ăn mừng đều do code tạo, không cần spritesheet.

**Model (bàn, đạo cụ):** `.glb` (glTF 2.0), Y-up, mặt trước +X (khớp renderer hiện tại), gốc tọa độ ở **tâm đáy**. Đơn vị thế giới: một ô cờ rộng 0.94, quân cờ cao ~1.0, đế đường kính ≤ 0.72. Không nhúng camera/đèn. Không dùng nén cần decoder ngoài (Draco, KTX2) ở v1. Texture ≤ 1024², riêng thân bàn (`board.*`) ≤ 2048² (v1.2, Owner ưu tiên đẹp).

**Animation (model):** do code điều khiển, model không cần clip.

**Model có animation (ngoại lệ, `prop.home_gate`):** clip nhúng trong GLB, game chọn theo tên; node, material, hướng và clip bắt buộc ghi trong `assets/source/A29/README.md`. Material đổi màu theo ghế của model này là `MAT_TeamColor` và `MAT_Energy`.

**Tô màu người chơi:** material cần đổi màu đặt tên `tint_primary` (màu ghế) và `tint_secondary` (màu ghế tối hơn), albedo trắng/xám. Ảnh 2D: kèm file `tint_mask` (trắng = vùng tô). Không vẽ sẵn 4 bản màu.

**Anchor:** ảnh 2D ghi `meta.anchor: [x, y]` chuẩn hóa 0–1, gốc trên-trái.

**Audio:** OGG + MP3, 44.1 kHz. Mỗi âm một cặp tệp cùng tên: `.ogg` role `main`, `.mp3` role `fallback`. Nhạc lặp ghi `meta.loopStart`/`meta.loopEnd` (giây). Yêu cầu A24 (`audio.sfx_board`, `audio.sfx_ui`, `audio.sfx_skills`, `audio.music`) trong `docs/assets/CODEX_PROMPT_AUDIO.md`; trước khi có asset READY, âm thanh vẫn được tổng hợp bằng code. Nhạc riêng từng bản đồ: asset `audio.music_<bản đồ>` (thảo nguyên `thao_nguyen`, `pho_viet`, `xuan_phu_quy`) chỉ có hai bài `match` và `victory`, khai ở trường `music` của `arena.<id>.json`; chưa giao thì dùng `audio.music` chung (menu luôn dùng nhạc chung).

**Bản quyền:** chỉ asset gốc hoặc có giấy phép cho phép dùng thương mại; ghi nguồn trong `notes`. Không mô phỏng nhân vật/thương hiệu của bên khác.

**Icon vật phẩm màu đầy đủ (`ui.item_art`, đề xuất A18):** khác các atlas mask ở trên, đây là ảnh màu (PNG/WebP, 1:1, game 256×256 và 128×128), nền tối hoặc trong suốt tùy biến thể; code **không** tô màu. Mỗi vật phẩm một tệp đặt tên theo ID không tiền tố `item.`. Gameplay chỉ tham chiếu `presentation.icon`; khi asset READY, game ưu tiên `ui.item_art` rồi mới tới atlas mask, thiếu thì dùng `fallback`.

**Lời bình khi đá quân (A27):** `ui.announcer_banners`, `ui.announcer_emblems` (frame = event id), `vfx.announcer_particles` (frame = tên preset), `audio.announcer_voice`, `audio.announcer_sfx` (tên tệp = event id). Asset ID khai báo ở một chỗ: `packages/content/packs/announcer.json`. Đều tùy chọn: thiếu thì game dùng bản vẽ CSS/canvas và âm thanh sẵn có. Băng nhiều lớp dùng thêm `ui.announcer_layers_<event id>` (atlas 7 frame: aura, particles, wingLeft, wingRight, emblem, backplate, gemstone; tải khi cần, không precache). Chi tiết: `docs/assets/CODEX_PROMPT_ANNOUNCER.md`.

**Băng dùng vật phẩm (A29):** `ui.item_banner_<độ hiếm>` (atlas 7 frame cùng tên với băng lời bình; tâm `emblem` để trống cho ảnh vật phẩm; tải khi vào trận, không chặn, không precache) và `audio.item_banner_sfx` (tên tệp = độ hiếm). Tiền tố ID ở `packages/content/packs/announcer.json` mục `item`. Đều tùy chọn: thiếu thì game dùng bản vẽ CSS và tiếng cut-in cũ. Vật phẩm đặt bẫy không hiện băng. Chi tiết: `docs/assets/CODEX_PROMPT_ITEM_BANNER.md`.

## 6. Ngân sách tổng

Nạp ban đầu ≤ 3 MB; một trận (đã gồm nạp ban đầu) ≤ 12 MB; ≤ 100k tam giác và ≤ 150 draw call trên điện thoại tầm trung.

## 7. Kiểm tra

```
pnpm assets:validate
```
Kiểm tra ID, trạng thái, trường bắt buộc, file tồn tại, `bytes`, `sha256` và `budget.maxBytes`. Codex chạy trước khi chuyển `READY`. Số tam giác, kích thước ảnh và tên material/clip hiện phải tự kiểm; Claude sẽ tự động hóa khi ghép (M1).

## 8. Phía game

`AssetManager` (`packages/assets`) chỉ dùng entry `READY`/`APPROVED`. `load(id, decode)` kiểm tra số byte và `sha256`, cache theo `id@version`; thiếu hoặc hỏng thì trả `null`, nơi gọi giữ placeholder và ghi cảnh báo. Game phục vụ `assets/runtime` dưới `/game-assets/`, chỉ các file có trong manifest.

Vai trò hiển thị → Asset ID khai báo trong `packages/content/packs/theme.*.json`.

Quy ước thêm: `ui.app_icon` ghi `meta.sizes` theo đúng thứ tự các file `main`.

**Chế độ 2v2 (TEAM_2V2):** danh tính đội là Tứ Linh (`ui.four_symbols_badges`, frame `thanh_long|bach_ho|chu_tuoc|huyen_vu`); frame của các atlas khác đặt theo khóa `art` (`azure_dragon` = Thanh Long, `bach_ho`, `crimson_phoenix` = Chu Tước, `huyen_vu`; Codex đã giao đủ bốn bộ ở v2). 14 asset `ui.team_*`, `ui.player_symbols`, `ui.target_indicators`, `ui.ping_icons`, `vfx.team_particles`, `audio.team_announcer_sfx` mô tả trong `docs/assets/TEAM_ASSET_CONTRACT.json` (thứ tự lớp quân cờ, quy tắc tô màu, frame bắt buộc). Màu cá nhân của người chơi được tô lúc chạy lên frame `*_mask` (xám trung tính); không sinh sprite riêng cho từng màu. Màu phe cố định. Tất cả tùy chọn: thiếu thì game vẽ bằng CSS/SVG.
