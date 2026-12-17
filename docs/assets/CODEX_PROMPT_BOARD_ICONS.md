Bạn là người làm asset cho game Cờ Cá Ngựa. Đọc `AGENTS.md`, `docs/assets/ASSET_CONTRACT.md` (bản 1.2), `docs/assets/ASSET_REQUESTS.json` và `assets/source/STYLE_GUIDE.md`, rồi làm mọi request đang `REQUESTED` dưới đây.

## Phong cách mới: đồng quê tre nứa
Tre đan, chiếu cói, gỗ mộc, đất nung, rơm, lá chuối, nắng sớm ấm. Thay phong cách sân đình cho bàn và đạo cụ; quân ngựa men sứ giữ nguyên và phải nổi bật trên nền mới. Màu ghế: #e0453a, #3b7de0, #f2b632, #3fae5a. Ưu tiên đẹp, nhưng không vượt budget từng request. Cập nhật STYLE_GUIDE theo phong cách này.

## Thứ tự làm
1. **Bộ icon riêng** (game không dùng emoji của máy): `ui.icon_atlas` (v2), `ui.skill_icon_atlas`, `ui.item_icon_atlas`, `ui.emote_atlas`. Ba atlas đầu là hình trắng đặc để code tô màu; atlas biểu cảm có màu, do ngựa chibi diễn. Nét vẽ tự làm, cùng độ dày, không chép từ emoji hay bộ icon có sẵn.
2. **Bàn và ô:** `board.san_dinh` (v2), `prop.tile_path`, `prop.tile_spawn`, `prop.tile_gate`, `prop.tile_home`, `prop.yard`.
3. **Trang trí:** `prop.center_emblem`, `prop.corner_decor`, `background.san_dinh` (v2).
4. **Đạo cụ:** `prop.dice` (v2), `prop.item_box` (v2), `prop.trap`.

## Lưu ý
- Giữ nguyên asset ID; bản làm lại là `version` mới trong thư mục `v2`, không sửa file đã phát hành.
- Ô cờ là model rời, code đặt theo bản đồ (48 hoặc 56 ô). Đừng vẽ ô vào model bàn.
- Đổi màu theo ghế bằng material `tint_primary` / `tint_secondary` (albedo trắng hoặc xám).
- Nâng `contractVersion` trong `ASSET_MANIFEST.json` lên 1.2.
- Xem trước cả bàn ghép (bàn + ô + sân + quân ngựa) ở góc nhìn 3/4 trước khi chuyển `READY`, lưu ảnh xem trước trong `assets/source/`.
- Chạy `pnpm assets:validate` trước và sau khi chuyển `READY`. Không sửa `apps/**`, `packages/**`, `ASSET_REQUESTS.json`.
