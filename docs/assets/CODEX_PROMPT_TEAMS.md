# Brief cho Codex: ô an toàn, đồng đội 2v2, chế độ chơi, hút năng lượng

Đọc `docs/assets/ASSET_CONTRACT.md` trước. Thông số đầy đủ (kích thước, ngân sách, tiêu chí) nằm ở `docs/assets/ASSET_REQUESTS.json` theo đúng ID dưới đây. Làm xong thì đăng ký vào `ASSET_MANIFEST.json` với trạng thái `READY`.

Phong cách: đồng quê tre nứa, nắng sớm ấm, cùng nét với ngựa men sứ và bộ icon hiện có. Không nhúng chữ hay logo.

## Thứ tự ưu tiên

| Ưu tiên | ID | Nội dung | Hiện game đang dùng gì thay |
|---|---|---|---|
| P2 | `prop.tile_safe` | Ô an toàn ở 4 góc bàn (glb, đáy y=0, mặt trên y=0.14). Phải nhận ra ngay là chỗ trú; không dùng 4 màu ghế (#e0453a #3b7de0 #f2b632 #3fae5a). | Khối màu xanh nhạt + vòng tròn và ngôi sao dựng bằng code |
| P2 | `ui.team_badge_atlas` | Huy hiệu `team_a` (tím #7b3fb5), `team_b` (xanh ngọc #0f7c8c). Hai hình khác nhau để người mù màu vẫn phân biệt. | Nhãn chữ A / B |
| P2 | `ui.mode_icon_atlas` | `co_dien` (bàn cờ gỗ), `toc_chien` (vó ngựa phóng nhanh), `sieu_cap` (ngựa có hào quang và hộp vật phẩm), `ca_nhan` (một kỵ sĩ), `dong_doi` (hai kỵ sĩ). | Ô chọn chỉ có chữ |
| P2 | `vfx.fx_energy_drain` | Giọt năng lượng bị rút khỏi quân rồi tan (Băng, Mộc, Lôi). | Chỉ đổi số trên thanh năng lượng |
| P3 | `ui.team_victory` | Tranh đội thắng: hai kỵ sĩ cùng nâng cờ, trung tính cho cả hai đội. | Bục xếp hạng hiện có |

## Ghi chú
- `prop.tile_safe` nằm cạnh `prop.tile_path`: cùng kích thước 0.94 x 0.14 x 0.94, không chi tiết nào nhô cao hơn mặt ô.
- Huy hiệu đội hiển thị rất nhỏ (18px) trên thẻ người chơi: hình đặc, viền tối, ít chi tiết.

## Cập nhật 2v2 (Thiên Long / Hỏa Phượng) — làm lại huy hiệu đội
Tên đội đã đổi từ "Đội A/B" thành **Thiên Long** (azure_dragon, #38BDF8, nền #102D4D) và **Hỏa Phượng** (crimson_phoenix, #FB7185, nền #4C1422). Huy hiệu hiện tại (sao tím, tim xanh ngọc) không còn khớp tên.
- P1 `ui.team_badge_atlas` (v2): vẽ lại hai frame `team_a` = rồng + khiên góc cạnh, `team_b` = phượng hoàng + lửa trong khung hình thoi/đôi cánh. Giữ nguyên id, tên frame, kích thước (256x128, hai frame 128x128) và định dạng atlas để game thay file là chạy.
- P1 `ui.team_emblems`: bộ lớn/nhỏ cùng thiết kế (4 frame: azure_dragon, crimson_phoenix, azure_dragon_s, crimson_phoenix_s).
- Quy tắc chung: không chữ trong ảnh; đọc được ở 18px; hai đội phân biệt được chỉ bằng hình dạng; màu phe cố định, không đổi theo màu quân của người chơi. Chi tiết: `docs/assets/ASSET_REQUESTS.json`, `docs/assets/TEAM_ASSET_CONTRACT.json`.
