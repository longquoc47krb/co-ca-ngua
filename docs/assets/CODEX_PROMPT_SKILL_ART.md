# Prompt cho Codex — icon kỹ năng nhân vật cùng phong cách với icon vật phẩm (A19)

Yêu cầu của Chủ dự án: làm lại icon 8 kỹ năng nhân vật theo **đúng phong cách bộ A18** (`ui.item_art`, hướng dẫn ở `assets/source/A18/ITEM_ART_STYLE.md`): stylized fantasy, ánh sáng viền, nền tối, một chủ thể lớn, màu đầy đủ (không tô bằng code), nguyên bản (không sao chép tài sản của Riot Games). Claude Code không tạo asset chính thức nên giao Codex.

## Phạm vi (8 kỹ năng, giữ nguyên ID, tên, công dụng)

| ID | Tên kỹ năng | Nhân vật | Icon hiện tại | Công dụng |
|---|---|---|---|---|
| `skill.thuc_ngua` | Thêm Một Điểm | Phong | `boost` | Trước khi tung: chọn +1 hoặc −1 cho lần tung kế tiếp (kết quả vẫn trong 1–6, không đổi đượ |
| `skill.khien_men` | Khiên Đá | Thạch | `shield` | Trước khi tung: một quân của bạn không bị đá, đẩy lùi, đóng băng, đổi chỗ hay dính bẫy tro |
| `skill.gieo_lai` | Tung Lại | Vân | `reroll` | Sau khi tung: bỏ kết quả và tung lại, bắt buộc nhận kết quả mới. Không dùng trong lượt thư |
| `skill.hat_lui` | Đẩy Lùi | Lôi | `push` | Trước khi tung: đẩy một quân đối thủ cách quân của bạn tối đa 8 ô lùi 4 ô. Không đá quân h |
| `skill.re_cuon` | Bẫy Rễ | Mộc | `roots` | Trước khi tung: giấu bẫy tại ô một quân của bạn hoặc 1–3 ô phía sau nó. Đối thủ dừng đúng  |
| `skill.dong_bang` | Đóng Băng | Băng | `freeze` | Trước khi tung: một quân đối thủ không đi được trong cả lượt chính kế tiếp (kể cả lượt thư |
| `skill.song_nguoc` | Đi Ngược | Thủy | `wave` | Sau khi tung: một quân của bạn đi lùi đúng số vừa tung và vẫn đá được quân phía sau; đá đư |
| `skill.ao_lua` | Đổi Chỗ | Hỏa | `mirage` | Trước khi tung: đổi chỗ một quân của bạn với một quân đối thủ ở phía trước, cách tối đa 8  |

Mỗi kỹ năng mang màu nguyên tố của nhân vật (Phong xanh ngọc, Thạch vàng đồng, Vân trắng-xám, Lôi vàng-tím điện, Mộc xanh lá, Băng xanh băng, Thủy xanh lam, Hỏa cam đỏ). Phân biệt với vật phẩm: khung/huy hiệu tròn hoặc lục giác có viền nguyên tố để người chơi nhận ra đây là kỹ năng chứ không phải vật phẩm.

## Bàn giao

- `ui.skill_art`: mỗi kỹ năng một tệp (tên theo ID bỏ tiền tố `skill.`) ở 256² và 128², WebP/PNG, nền tối hoặc trong suốt (nếu dùng làm nút nền trong suốt thì ghi rõ). Ghi vào `docs/assets/ASSET_MANIFEST.json`.
- Sao lưu `ui.skill_icon_atlas` cũ trước khi thay (giữ làm dự phòng).
- Contact sheet, Before/After, bổ sung `ITEM_ART_STYLE.md` một mục kỹ năng; không chữ/số/watermark; nhận diện được ở 32/48/64 px.
- Chạy `pnpm assets:validate`, báo Claude để ghép vào nút kỹ năng, thẻ nhân vật và cảnh tuyệt chiêu.
