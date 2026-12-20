# Giao Codex: sửa lỗi lớp tủ đồ ngựa (v1 → v2)

Ghép các lớp v1 ở cỡ thật 512×512 thì lộ lỗi mà ảnh xem trước thu nhỏ không thấy. Ảnh minh họa:

![Nón và áo bà ba](wardrobe_fix/baba_hat.png)

![Ba kiểu bờm × không áo, khăn, áo đua, giáp](wardrobe_fix/no_hat.png)

## Lỗi cần sửa

| Asset | Lỗi | Yêu cầu |
|---|---|---|
| `piece.wardrobe.outfit_baba_front` (nón lá) | Chỉ là một vòm mỏng rỗng, lơ lửng, lệch ra sau; không có mặt trong và vành dưới; tai đâm xuyên qua nón | Vẽ lại nón lá hoàn chỉnh, đội khít trên đỉnh đầu, có mặt trong vành; tai nằm trước hoặc ló ra hợp lý, không xuyên; không che mắt; khớp cả 3 kiểu bờm |
| `piece.wardrobe.outfit_baba` | Hai bên thân có mảng pixel bị kéo nhòe thành khối chữ nhật, tràn ra ngoài dáng cổ và đè lên đế | Cắt đúng theo dáng thân, mép sạch, vẽ liền phần vải hai bên |
| `piece.wardrobe.head_spiky` | Mép dưới-sau của đầu bị cắt thẳng, hở khe giữa bờm và cổ; vệt trắng trán là tam giác gãy, lệch | Nối liền bờm với cổ; vệt trắng liền nét, nằm giữa trán |
| `piece.wardrobe.head_flow` | Sau đầu có đường cắt thẳng đứng giữa bờm và cổ | Xóa đường cắt, chuyển tiếp mềm |
| `piece.wardrobe.head_braid` | Gần tai trái có mảnh chữ nhật thừa | Xóa mảnh thừa |

## Asset mới: biểu cảm chỉ có phần mặt `piece.wardrobe.emote`

`piece.horse.emote_overlay` v1 vẽ lại cả đầu (bờm nâu, lông kem). Dán lên ngựa ghép thì đè mất bờm, màu lông và để lại đường cắt ngang cổ:

![Lớp biểu cảm cũ trên ngựa ghép](wardrobe_fix/emote_bug.png)

- 8 nét: `laugh`, `joy`, `cool`, `angry`, `cry`, `thumbs_up`, `fire`, `horse`; lớp sau `fire_back`, `horse_back`. Giữ tên frame như v1.
- **Chỉ vẽ mắt, lông mày, miệng và đạo cụ** (nước mắt, kính, lửa, ngón cái...). Không vẽ đầu, bờm, tai, cổ.
- Mắt và lông mày mới phải che kín mắt, mày gốc bằng một mảng lông nhỏ, mép mềm. Mảng này tô theo màu lông nên để xám trung tính sáng trong `main` và trắng trong `tint_mask`, cùng sắc độ với `body`/`head_*` ở chỗ đó. Phần khác trong `tint_mask` để đen.
- Mảng che không được đè lên pixel bờm của bất kỳ kiểu đầu nào.
- Atlas 2048×1536, ô 512×512 (4 cột, 3 hàng), mỗi ô khớp 1:1 với canvas quân, kèm JSON tọa độ. Files: `main`, `tint_mask`, `atlas_data`.
- Ghép: `_back` → thân → áo → đầu → nón → biểu cảm (đã tô màu lông).
- Kèm ảnh ghép thử 8 nét × 3 đầu ở cỡ thật, có ít nhất màu kem và màu đen.
- Không sửa `piece.horse.emote_overlay` v1: ngựa mặc định vẫn dùng.

## Asset mới: 4 áo tài xế công nghệ

Đưa 4 áo khoác của ngựa cũ thành lớp áo ghép được, thay cho `outfit_racer`. Tách áo từ sprite cũ (`assets/runtime/piece/horse_courier_*`) rồi chỉnh cho khớp `piece.wardrobe.body`.

| ID | Dáng áo | Lấy dáng từ |
|---|---|---|
| `piece.wardrobe.outfit_courier_stripe` | cổ đứng màu áo, sọc dọc hai tay, khóa kéo có ngôi sao | `horse_courier_green` (xanh lá) |
| `piece.wardrobe.outfit_courier_hood` | có mũ trùm sau gáy, vai phối mảng, vạch phản quang ngang, hai túi xéo | `horse_courier_yellow` (vàng) |
| `piece.wardrobe.outfit_courier_chevron` | mảng chéo chữ V hai bên thân, cổ đứng | `horse_courier_teal` (xanh ngọc) |
| `piece.wardrobe.outfit_courier_pocket` | dải ngang trước ngực, túi ngực có nắp và khuy | `horse_courier_orange` (cam đỏ) |

- `tint_mask` phủ phần vải theo màu áo (người chơi đổi được màu nào cũng được); phần vải trắng, vạch phản quang, khóa kéo, khuy giữ màu vẽ sẵn.
- **Không logo, tên hay chữ** của bất kỳ hãng nào.
- Không làm mũ bảo hiểm.
- Áo phải ôm đúng thân, không che mặt, không đè bím tóc của `head_braid` một cách vô lý.

## Cách kiểm trước khi bàn giao
- Ghép **body → áo → đầu → phụ kiện trước** ở đúng 512×512, đủ 3 đầu × mọi lựa chọn áo, gồm không áo, xem ở 100%, không chỉ xem ảnh thu nhỏ.
- Đặt trên nền tối để thấy mép và khe hở.
- Lưu ảnh ghép cỡ thật vào `assets/source/wardrobe/`.

## Bàn giao
Quy cách như `docs/assets/CODEX_PROMPT_WARDROBE.md`. Đặt file sửa vào thư mục `v2/`, cập nhật `version: 2`, `path`, `bytes`, `sha256` trong `ASSET_MANIFEST.json` (`status: READY`), rồi chạy `pnpm assets:validate`. Sửa cả `tint_mask` cho khớp.
