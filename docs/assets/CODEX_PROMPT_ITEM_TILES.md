# Prompt cho Codex — ô vật phẩm cố định và thẻ chọn vật phẩm (A15)

Đọc `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json`, `docs/design/ITEM_SYSTEM.md` (mục 1–2), rồi làm sáu request `REQUESTED` dưới đây vào `assets/runtime/`, cập nhật `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`. Giữ phong cách "đồng quê tre nứa" đã duyệt (xem `prop.item_box`, `ui.cutin_frame`).

Bối cảnh: hệ vật phẩm đổi từ hộp ngẫu nhiên sang **8 ô cố định** trên bàn. Quân dừng đúng ô thì mở hộp thoại **chọn 1 trong 3** thẻ. Ô nhặt xong thì ẩn hộp, hồi lại sau 2 vòng.

| ID | Loại | Ghi chú chính |
|---|---|---|
| `prop.item_tile` | GLB ≤ 200 KB | bệ + hộp quà; **hai node tên `base` và `crate`** để code ẩn hộp khi ô đang hồi |
| `ui.rarity_atlas` | PNG + JSON 1280×256 | 5 frame `common`, `uncommon`, `rare`, `epic`, `legendary`; hình đặc trắng, **khác nhau về hình dạng** (không chỉ về màu) |
| `ui.draft_card_frame` | PNG 512×704 | khung thẻ; vùng icon x 0.2–0.8 / y 0.08–0.42, vùng chữ x 0.1–0.9 / y 0.46–0.9; viền trung tính để code tô màu |
| `vfx.item_pickup` | spritesheet 4×4 | hộp bật nắp, ánh sáng vọt lên; trắng, code tô màu |
| `vfx.item_respawn` | spritesheet 4×4 | hộp hiện lại, nhẹ, ≤ 0.7 s |
| `vfx.item_contact_shadow` | PNG 256×256 | bóng tròn mờ |

Quy ước: frame/node đặt tên đúng như bảng (chữ thường, gạch dưới); không sửa asset đã `INTEGRATED`; Claude chỉ ghép sau khi manifest ghi `READY`/`APPROVED`.
