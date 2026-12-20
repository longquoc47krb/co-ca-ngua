# Giao Codex: tủ đồ ngựa mới (kiểu ngựa · màu lông · màu áo · kiểu áo)

Người chơi ghép quân ngựa từ bốn lựa chọn: **3 kiểu bờm/mặt**, **6 màu lông**, **10 màu áo**, **4 kiểu áo** hoặc không mặc áo. Tất cả miễn phí. Code tô màu và chồng lớp lúc chạy, nên **không vẽ sẵn từng tổ hợp**.

Gốc để vẽ: `assets/runtime/piece/horse_base/v1/horse.png` (dáng, đế, góc 3/4 quay phải, phong cách men sứ chibi) và `assets/source/STYLE_GUIDE.md`.

## Quy cách chung cho mọi lớp
- PNG RGBA 512×512, `anchor` [0.5, 0.875], nền trong suốt, không bake bóng đổ.
- Mỗi lớp hai file cùng kích thước: `main` và `tint_mask` (trắng = vùng tô). Trong `main`, vùng tô là xám trung tính sáng, giữ nguyên khối và nét bóng men.
- Các lớp khớp nhau từng pixel khi đặt chồng ở cùng tọa độ. Thân giống hệt nhau cho cả ba kiểu.
- Mắt và miệng giữ đúng vị trí, kích thước như ngựa hiện tại, để lớp biểu cảm `piece.horse.emote_overlay` vẫn khớp.
- Tối đa 300 KB mỗi file `main`. Lật ngang vẫn đúng. Đọc được hình bóng ở 64 px.

Thứ tự chồng (dưới lên): thân → áo → đầu (bờm, mặt) → phụ kiện trước (nếu có) → biểu cảm.

## 1. Thân: `piece.wardrobe.body`
Thân, chân và đế, chưa có bờm và áo. `tint_mask` phủ **lông và đế** (đế cùng màu lông).

## 2. Ba kiểu bờm/mặt
`tint_mask` phủ bờm và các vùng lông trên đầu. Code tô bờm đậm hơn lông.

| ID | Kiểu |
|---|---|
| `piece.wardrobe.head_flow` | bờm dài bay, như ngựa hiện tại |
| `piece.wardrobe.head_braid` | bờm tết hai bím, má hồng |
| `piece.wardrobe.head_spiky` | bờm dựng ngắn, vệt trắng giữa trán (vệt trắng không tô) |

## 3. Bốn kiểu áo
`tint_mask` phủ phần vải theo màu áo; viền, khuy, chi tiết kim loại giữ màu vẽ sẵn.

| ID | Áo |
|---|---|
| `piece.wardrobe.outfit_scarf` | khăn lụa quàng cổ, như mặc định hiện nay |
| `piece.wardrobe.outfit_racer` | áo khoác đua, như bộ áo khoác hiện nay |
| `piece.wardrobe.outfit_baba` | áo bà ba |
| `piece.wardrobe.outfit_baba_front` | nón lá của bộ bà ba, lớp nằm trên đầu, không che mắt |
| `piece.wardrobe.outfit_armor` | giáp tre đan |

## 4. Icon tab: `ui.wardrobe_tab_atlas`
WebP + JSON, 4 frame 128×128, vẽ màu, không chữ, đọc được ở 32 px: `horse_type`, `fur_color`, `outfit_color`, `outfit_style`.

## Bảng màu lông (code dùng để tô, để bạn thử phối)
kem `#f3e6cf`, nâu `#8a5a36`, hạt dẻ `#b4562e`, đen `#3a3634`, xám `#9aa0a6`, vàng kim `#e0b25a`.

10 màu áo lấy trong `packages/content/packs/theme.san-dinh.json` (`outfits[].color`).

## Bàn giao
Đặt file vào `assets/runtime/piece/wardrobe_*/v1/`, đăng ký `ASSET_MANIFEST.json` với `status: READY`, chạy `pnpm assets:validate`. Kèm một ảnh ghép thử đủ 3 kiểu × 5 lựa chọn áo (gồm không áo) ở ít nhất 3 màu lông trong `assets/source/wardrobe/`.

## Luật trong trận (cho phần code, Codex không cần làm gì thêm)
- **Màu áo không được trùng** giữa các người chơi trong một trận (server kiểm tra, máy tự chọn màu còn trống).
- Màu lông, kiểu bờm và kiểu áo được phép trùng. Đế theo màu lông; quân của ai vẫn có vòng màu ghế và huy hiệu.
