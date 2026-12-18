# Prompt cho Codex — asset giao diện (UI-01 → UI-08)

Đọc `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` và `assets/source/ui_kit/README.md`, rồi sản xuất các asset dưới đây vào `assets/runtime/` và cập nhật `docs/assets/ASSET_MANIFEST.json`. Chạy `pnpm assets:validate` trước khi chuyển `READY`.

| Asset ID | type | Nguồn trong ui_kit | Frame | Budget |
|---|---|---|---|---|
| `background.lobby` | image | `sunrise.webp` (vẽ lại bản ngang 2560×1440) | — | 600 KB |
| `ui.navigation_atlas` | atlas | `navigation.png` + `navigation.json` | 24 icon | 120 KB |
| `ui.lobby_art` | atlas | `art/` | welcome, dice, create_room, join_room, crown, leaves, bag | 700 KB |
| `ui.victory_art` | atlas | `art/` | victory, champion, podium, trophy | 700 KB |
| `ui.logo` (version mới) | image | `art/logo.png` | — | 200 KB |

Quy định chung:
- Tên frame đúng như bảng; `atlas_data` là JSON `{"frames":{"tên":{"x","y","w","h"}}}` giống các atlas đã giao.
- Nền trong suốt cho mọi atlas và logo.
- Không làm nút/khung: game vẽ bằng CSS nên không cần `controls.png`.
- Game đã ghép sẵn theo ID; thiếu cái nào thì dùng hình vẽ tạm, giao từng cái được.
