# Mẫu prompt tạo bản đồ (theme) mới

Một bản đồ chỉ đổi **hình**: bàn, ô, cảnh, ánh sáng. Đường đi, luật, cân bằng giữ nguyên.

Cách dùng: điền bảng ở mục 0, gửi **Prompt 1** cho Codex (vẽ asset), rồi gửi **Prompt 2** cho Claude Code (ghép). Thay mọi chỗ `{{...}}` trước khi gửi.

## 0. Thông tin cần điền

| Biến | Ý nghĩa | Ví dụ |
|---|---|---|
| `{{TEN}}` | tên hiển thị | Băng Nguyên Huyền Thoại |
| `{{ID}}` | id bản đồ, chữ thường nối gạch ngang, ≤ 32 ký tự | `bang-nguyen` |
| `{{SUF}}` | hậu tố Asset ID, chữ thường nối gạch dưới | `bang_nguyen` |
| `{{BOI_CANH}}` | cảnh xa và quanh bàn | núi tuyết, hồ băng, cực quang, lều da |
| `{{BANG_MAU}}` | 4–6 màu chủ đạo (mã hex) | `#dff4ff`, `#6fb7e8`, `#2d4f7c`, `#f2c14e` |
| `{{VAT_LIEU}}` | chất liệu tường, ô, bệ | đá phủ tuyết, băng trong, viền bạc |
| `{{ANH_MAU}}` | đường dẫn ảnh tham chiếu (đính kèm nếu có) | `assets/source/{{SUF}}/reference.png` |

---

## Prompt 1 — Codex vẽ asset

```
Vai trò: bạn sản xuất asset cho game Cờ Cá Ngựa (Three.js). Làm bộ hình cho bản đồ mới "{{TEN}}" (id `{{ID}}`).

Art direction
- Bối cảnh: {{BOI_CANH}}
- Bảng màu: {{BANG_MAU}}
- Chất liệu: {{VAT_LIEU}}
- Ảnh tham chiếu: {{ANH_MAU}}
- Phong cách hoạt hình vẽ tay, sáng, cùng một nét giữa ảnh nền và texture model. Nguyên bản: không dùng logo, nhân vật hay asset của game khác.

Đọc trước: CLAUDE.md, docs/assets/ASSET_CONTRACT.md, docs/assets/ASSET_SPEC.md, và bộ mẫu đã làm trong assets/source/grassland/.

Quy ước model
- GLB (glTF 2.0), Y-up, mặt trước +X, gốc ở tâm đáy, texture nhúng trong GLB, không Draco/KTX2.
- Phần đổi màu theo ghế: material tên `tint_primary`, albedo trắng/xám. Lửa đuốc: material tên `fire` (game cho bập bùng).
- Không bake bóng đổ có hướng; không nhúng quân, xúc xắc, vật phẩm, cổng chuồng, chữ hay UI.
- Tâm hai ô cách nhau 1.1; quân cao khoảng 1.0, đế ≤ 0.72.

Asset cần giao (bắt buộc)
| Asset ID | Nội dung | Kích thước | Trần |
|---|---|---|---|
| board.{{SUF}} | nền bàn + khung viền, 4 đuốc/trụ ở góc; mặt chơi phẳng tại y = 0, gốc ở tâm mặt trên | ngang 17.5 × 17.5, mặt chơi trống trong ±7.15 | 2.5 MB, 14k tam giác |
| prop.tile_path_{{SUF}} | ô đường thường | 0.94 × cao 0.14 × 0.94 | 60 KB, 150 |
| prop.tile_safe_{{SUF}} | ô an toàn, nhìn là nhận ra | 0.94, cao ≤ 0.2 | 80 KB, 300 |
| prop.tile_spawn_{{SUF}} | ô ra quân, `tint_primary`, ngôi sao | 0.94 | 60 KB, 150 |
| prop.tile_gate_{{SUF}} | ô cửa chuồng, `tint_primary`, mũi tên hướng +X | 0.94 | 60 KB, 150 |
| prop.tile_home_{{SUF}} | bậc về đích, `tint_primary` | 0.8 | 60 KB, 150 |
| prop.yard_{{SUF}} | bệ chuồng tròn, mặt `tint_primary`, 4 chỗ đứng tại (±0.77, ±0.77) | đường kính ≤ 3.6, mặt bệ cao 0.12 | 250 KB, 2k |
| prop.center_emblem_{{SUF}} | bệ xúc xắc giữa bàn | đường kính ≤ 1.75, cao ≤ 0.15 | 180 KB, 1.5k |
| background.{{SUF}}_far | ảnh đục: trời, cảnh xa, mặt đất. Đường chân trời ở 35–40% tính từ trên; nửa dưới là mặt đất phẳng, thoáng (bàn nằm lên đó) | 2560 × 1440 webp | 450 KB |
| background.{{SUF}}_mid | ảnh trong suốt: cây, công trình ở hai mép, mỗi bên ≤ 20% bề ngang; giữa trống hẳn | 2560 × 1440 webp | 350 KB |
| background.{{SUF}}_fore | ảnh trong suốt: cỏ, đá, đồ vật ở hai góc dưới | 2560 × 1440 webp | 300 KB |

Asset tùy chọn
| Asset ID | Nội dung | Trần |
|---|---|---|
| prop.wall_foliage_{{SUF}} | một model bao bốn cạnh: cây bụi, hoa, đá vụn quanh tường; không lấn vào ±7.15, không quá y = 0.7, trải tối đa ±9.75; lá là thẻ cắt alpha (MASK); gốc ở tâm mặt bàn | 600 KB, 8k |
| prop.corner_decor_{{SUF}} | trụ góc, có `tint_primary`, chân ≤ 0.9, cao ≤ 1.2 (chỉ cần khi board không có đuốc góc) | 180 KB, 1.5k |
| prop.home_gate_{{SUF}} | cổng chuồng riêng, giữ đúng tên node, material và 4 clip animation của prop.home_gate (xem assets/source/A29/README.md) | 300 KB, 2k |
| prop.dice_{{SUF}} | xúc xắc, cùng kích thước và thứ tự mặt như prop.dice | theo prop.dice |

Cách giao
1. Thêm yêu cầu cho từng ID vào docs/assets/ASSET_REQUESTS.json (đủ các trường như mục `prop.wall_foliage_grassland`).
2. Nguồn để trong assets/source/{{SUF}}/, kèm ảnh chụp từng model và một ảnh concept toàn cảnh.
3. File phát hành trong assets/runtime/, khai trong docs/assets/ASSET_MANIFEST.json.
4. Chạy `pnpm assets:validate` cho tới khi không lỗi, rồi mới đặt READY.
5. Không có công cụ sinh ảnh hoặc dựng model thì nói rõ, không đánh dấu READY cho placeholder.
Không sửa mã trong apps/ và packages/.
```

---

## Prompt 2 — Claude Code ghép vào game

```
Ghép bản đồ mới "{{TEN}}" (id `{{ID}}`, hậu tố asset `{{SUF}}`). Codex đã giao asset.

1. Đọc docs/ARCHITECTURE.md mục "Bản đồ (cảnh chơi)" và docs/assets/ASSET_MANIFEST.json; chỉ dùng asset READY/APPROVED. Thiếu asset nào thì liệt kê, phần đó giữ hình mặc định.
2. Tạo packages/content/packs/arena.{{ID}}.json theo mẫu arena.thao-nguyen.json:
   - `assets`: chỉ khai phần khác theme gốc.
   - `scene`: layers (far/mid/fore), hemisphere, sun, motes lấy theo bảng màu {{BANG_MAU}}; `hideCorners` nếu board đã có đuốc góc; `wallDecor` nếu có prop.wall_foliage_{{SUF}}; `lift` (0–50, mặc định 30) để chỉnh đường chân trời.
3. Thêm vào ARENAS trong packages/content/src/index.ts. Không đổi luật, engine hay đường đi.
4. Cảnh dựng bằng code (cỏ, hoa, đá quanh tường trong apps/web/src/three/scenery.ts) đang mang màu đồng cỏ. Nếu bản đồ không có wallDecor thì đưa màu đó vào dữ liệu `scene`, đừng hard-code theo id.
5. Xem trong game thật và chụp màn hình: desktop 1366×768 và 1811×868, điện thoại 390×844, cả bàn 48 ô và 56 ô. So với {{ANH_MAU}}. Kiểm: không che ô và quân, đọc được thẻ người chơi, túi đồ, nhật ký trên nền sáng; chế độ đồ họa Thấp; chuyển qua lại với bản đồ cũ.
   (Chọn sẵn bản đồ khi test: localStorage `ccn.arena.v1` = `{{ID}}`.)
6. Chạy `pnpm assets:validate && pnpm typecheck && pnpm test && pnpm build && pnpm --filter @ccn/server smoke && pnpm e2e`. Trước khi chạy e2e, tắt dev server và các tiến trình test cũ.
7. Cập nhật TASKS.md, CHANGELOG.md, trạng thái trong ASSET_REQUESTS.json (INTEGRATED).

Báo lại: ảnh chụp, phần nào còn khác ảnh mẫu và cần Codex vẽ thêm, phần nào chưa kiểm được. Chưa commit nếu tôi chưa bảo.
```
