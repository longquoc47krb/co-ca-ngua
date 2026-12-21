# ASSET SPEC — Bàn cờ "Thảo Nguyên Huyền Thoại" (theme `thao-nguyen`)

Người làm: Codex. Người ghép: Claude. Mô tả art direction, bảng màu và nội dung từng ảnh: tài liệu "Fantasy Grassland Board Redesign" của Owner (mục 3, 5–7). File này quy định **cách giao** để ghép được vào game.

## 1. Hiện trạng kỹ thuật

- Three.js. Bàn dựng bằng code từ dữ liệu bản đồ, mỗi phần thay bằng một model GLB theo Asset ID trong theme (`packages/content/packs/theme.san-dinh.json`). Thiếu asset nào thì phần đó giữ hình cũ.
- Hai cỡ bàn: 48 ô (lưới 13) và 56 ô (lưới 15). Khoảng cách tâm hai ô 1.1; ô rộng 0.94; quân cao ~1.0, đế ≤ 0.72. Model bàn dựng theo lưới 13, game phóng ngang ×15/13 cho bàn 56 ô.
- Mỗi ô là một đối tượng riêng (highlight, chọn). Vị trí ô, chuồng, đường về đích lấy từ bản đồ; **ảnh concept không dùng để suy ra số ô**.
- Ánh sáng, bóng đổ, parallax, hiệu ứng môi trường do code làm. Không bake bóng hướng, không nhúng quân, xúc xắc, vật phẩm, cổng chuồng, UI hay chữ.
- Theme cũ `san-dinh` được giữ nguyên: mọi asset mới dùng **ID mới**.

## 2. Quy ước chung

Theo `ASSET_CONTRACT.md`: GLB (glTF 2.0), Y-up, mặt trước +X, gốc ở tâm đáy, không Draco/KTX2, texture nhúng trong GLB. Phần đổi màu theo ghế đặt tên material `tint_primary`, albedo trắng/xám. Nguồn đặt trong `assets/source/grassland/`, file phát hành trong `assets/runtime/`, khai trong `ASSET_MANIFEST.json`.

## 3. Danh sách giao (yêu cầu tương ứng đã có trong `ASSET_REQUESTS.json`)

Concept có khung đá, trụ đuốc, bệ triệu hồi và phiến đá có khối: chỉ texture phẳng thì không đạt, nên giao dạng **model**.

| Asset ID | Nội dung | Kích thước (đơn vị thế giới) | Trần |
|---|---|---|---|
| `board.grassland` | thảm cỏ + khung thành đá, pha lê 4 cạnh, trụ đuốc 4 góc. Mặt cỏ phẳng tại y = 0, gốc ở tâm mặt trên | ngang 17.5 × 17.5 như `board.san_dinh` v2; mặt chơi trống trong ±7.15 | 2.5 MB, 14k tam giác |
| `prop.tile_path_grassland` | phiến đá be khắc lá | 0.94 × cao 0.14 × 0.94 | 60 KB, 150 tg |
| `prop.tile_safe_grassland` | ô an toàn (bụi hoa thấp + khiên), cao ≤ 0.2 để quân đứng được | 0.94 | 80 KB, 300 tg |
| `prop.tile_spawn_grassland` | phiến `tint_primary`, ngôi sao | 0.94 | 60 KB, 150 tg |
| `prop.tile_gate_grassland` | phiến `tint_primary`, mũi tên hướng **+x** | 0.94 | 60 KB, 150 tg |
| `prop.tile_home_grassland` | phiến `tint_primary`, rune vàng nhỏ | 0.8 | 60 KB, 150 tg |
| `prop.yard_grassland` | bệ triệu hồi tròn: viền đá + vàng, mặt `tint_primary`, 4 vị trí quân tại (±0.77, ±0.77) | đường kính ≤ 3.6, mặt bệ cao 0.12 | 250 KB, 2k tg |
| `prop.center_emblem_grassland` | bệ xúc xắc: đá tròn, viền vàng, la bàn | đường kính ≤ 1.75, cao ≤ 0.15 | 180 KB, 1.5k tg |
| `prop.corner_decor_grassland` | trụ đá có pha lê/đuốc, viên đá `tint_primary` | chân ≤ 0.9, cao ≤ 1.2 | 180 KB, 1.5k tg |
| `prop.home_gate_grassland` | (tùy chọn) cổng đá cổ có rêu, **giữ đúng** node, material, clip của `prop.home_gate` | như bản hiện tại | 300 KB, 2k tg |
| `background.grassland_far` | ảnh đục: trời, núi, thành, thác | 2560 × 1440 webp | 450 KB |
| `background.grassland_mid` | ảnh trong suốt: đồi, cây, lều, cờ; chừa giữa | 2560 × 1440 webp | 350 KB |
| `background.grassland_fore` | ảnh trong suốt: cỏ, hoa, đá, thùng ở hai góc dưới và hai cạnh; 60% giữa trống | 2560 × 1440 webp | 300 KB |

Kèm `assets/source/grassland/grassland_concept_preview.png` (chỉ để so art direction) và ảnh chụp từng model.

Bốn texture nguồn trong tài liệu (`grassland_surface`, `grassland_stone`, `grassland_frame`) dùng để dựng các model trên, giữ trong `assets/source/grassland/`; game không tải rời.

## 4. Kiểm tra trước khi giao

`pnpm assets:validate` không lỗi; GLB đúng trần dung lượng và tam giác; ảnh trong suốt có alpha thật; không logo hay asset của League of Legends. Không có công cụ sinh ảnh thì báo rõ và giao prompt, không đánh dấu READY.

## 5. Việc Claude làm sau khi có asset

Thêm `packs/arena.thao-nguyen.json` và chọn bản đồ khi tạo trận; nền ba lớp có parallax; ánh sáng/bóng theo theme; hiệu ứng môi trường; gắn vào mức đồ họa sẵn có (Thấp: nền tĩnh, không hạt); chụp so với concept trên desktop và mobile.

## 6. Đợt 2 — để sát ảnh tham chiếu của Owner

Đợt 1 đã ghép. So với ảnh tham chiếu, các phần sau cần hình mới (giao phiên bản mới của cùng ID, giữ kích thước, điểm neo, tên material):

| Asset ID | Cần sửa |
|---|---|
| `board.grassland` v2 | tường đá sáng màu hơn, khối không đều, có rêu; hai góc xa là đuốc, hai góc gần là trụ pha lê xanh; cờ lam huy hiệu ngựa cắm hai góc xa |
| `prop.wall_foliage_grassland` (ID mới) | dây leo, hoa, bụi cỏ vẽ tay quanh tường, thay cỏ khối tròn; yêu cầu đầy đủ trong `ASSET_REQUESTS.json`, game đã ghép sẵn |
| `prop.yard_grassland` v2 | bệ có viền vàng dày, chạm khắc, bốn mũi nhọn gắn đá quý; bốn đế tròn viền vàng cho quân tại (±0.77, ±0.77); mặt men có hoa văn lá |
| `prop.tile_path_grassland` v2 | phiến đá kem sáng, khắc cụm lá rõ hơn |
| `prop.tile_safe_grassland` v2 | bồn hoa viền đá và vàng, hoa nhiều màu |
| `prop.dice` bản theme (ID mới `prop.dice_grassland`, tùy chọn) | xúc xắc trắng ngà, chấm đen |

Quân ngựa giáp trong ảnh thuộc hệ tủ đồ (`piece.wardrobe.*`), là việc riêng, không nằm trong theme bàn.
