# Lộ trình hệ thống kỹ năng V2

| Phase | Nội dung | Trạng thái |
|---|---|---|
| 1 | Audit engine và luật hiện tại | **Xong** (`docs/design/SKILL_SYSTEM.md`) |
| 2 | Registry trạng thái hiệu ứng (xếp chồng, miễn nhiễm, giảm dần), bảng tương tác | **Xong** (5 trạng thái; còn lại thêm khi có kỹ năng dùng) |
| 3 | Energy, hồi chiêu, pha lượt/hook | **Energy xong**; hook pha lượt, Reaction, EventBus chưa làm |
| 4 | Thêm nhân vật/kỹ năng (không dùng slot P/Q/W/R), 30 vật phẩm có độ hiếm | Chưa làm |
| 5 | UI (HUD, xem trước phạm vi), animation, VFX, yêu cầu asset cho Codex | Chưa làm (đã có thanh năng lượng) |
| 6 | AI dùng kỹ năng ba cấp độ | Chưa làm |
| 7 | Multiplayer: trùng request, reconnect, replay cho kỹ năng mới | Chưa làm (`energy` đã vào `TurnInfo`) |
| 8 | Mô phỏng hàng nghìn trận, `BALANCE_REPORT.md` | Chưa làm |
| 9 | Sửa lỗi, tối ưu, hoàn thiện tài liệu | Chưa làm |

Mỗi phase có test riêng và commit riêng. Khi đổi luật phải bump `ENGINE_VERSION`.
