# A24 · Nguồn âm thanh

Ngoại trừ match v3 và ba tiếng móng ngựa của gói bàn cờ v3 được ghi riêng bên dưới, tác giả của các âm thanh là OpenAI Codex theo yêu cầu của chủ dự án. Âm thanh gốc tạo riêng cho dự án, được sử dụng thương mại, không yêu cầu ghi công. Không có sample, bản ghi, giọng nói hoặc giai điệu của bên thứ ba. Không gắn nhãn CC0.

Nguồn là synthesize.py, dùng NumPy tạo sóng, nhiễu lọc, cộng hưởng và phối nhạc. FFmpeg mã hóa Vorbis và MP3. Chạy bằng Python với NumPy và FFmpeg trên PATH. levels.json ghi kết quả đo sau giải mã.

Đề bài A24 yêu cầu gỗ, sứ, chuông đồng, trống nhỏ, sáo trúc, kỹ năng nguyên tố và giai điệu ngũ cung vui tươi. Bảng bàn cờ có 19 tên, bổ sung dice_roll_2, capture_2 và item_pickup_2 để đủ 22.

Nhạc lặp theo giây từ 0 đến 64 cho menu và 0 đến 96 cho match. Victory dài 8 giây, phát một lần. Chỉ tải một định dạng cho mỗi âm.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| `sfx_board/v1/bonus_turn.ogg` | synthesize.py · bonus_turn | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/bonus_turn.mp3` | synthesize.py · bonus_turn | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/capture.ogg` | synthesize.py · capture | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/capture.mp3` | synthesize.py · capture | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/capture_2.ogg` | synthesize.py · capture_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/capture_2.mp3` | synthesize.py · capture_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/combo_2.ogg` | synthesize.py · combo_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/combo_2.mp3` | synthesize.py · combo_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/combo_3.ogg` | synthesize.py · combo_3 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/combo_3.mp3` | synthesize.py · combo_3 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/combo_4.ogg` | synthesize.py · combo_4 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/combo_4.mp3` | synthesize.py · combo_4 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/dice_roll.ogg` | synthesize.py · dice_roll | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/dice_roll.mp3` | synthesize.py · dice_roll | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/dice_roll_2.ogg` | synthesize.py · dice_roll_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/dice_roll_2.mp3` | synthesize.py · dice_roll_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/home.ogg` | synthesize.py · home | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/home.mp3` | synthesize.py · home | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/home_bonus.ogg` | synthesize.py · home_bonus | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/home_bonus.mp3` | synthesize.py · home_bonus | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/hop_1.ogg` | synthesize.py · hop_1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/hop_1.mp3` | synthesize.py · hop_1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/hop_2.ogg` | synthesize.py · hop_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/hop_2.mp3` | synthesize.py · hop_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/hop_3.ogg` | synthesize.py · hop_3 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/hop_3.mp3` | synthesize.py · hop_3 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_pickup.ogg` | synthesize.py · item_pickup | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_pickup.mp3` | synthesize.py · item_pickup | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_pickup_2.ogg` | synthesize.py · item_pickup_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_pickup_2.mp3` | synthesize.py · item_pickup_2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_respawn.ogg` | synthesize.py · item_respawn | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_respawn.mp3` | synthesize.py · item_respawn | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_use.ogg` | synthesize.py · item_use | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/item_use.mp3` | synthesize.py · item_use | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/lose.ogg` | synthesize.py · lose | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/lose.mp3` | synthesize.py · lose | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/spawn.ogg` | synthesize.py · spawn | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/spawn.mp3` | synthesize.py · spawn | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/trap_trigger.ogg` | synthesize.py · trap_trigger | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/trap_trigger.mp3` | synthesize.py · trap_trigger | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/turn_start.ogg` | synthesize.py · turn_start | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/turn_start.mp3` | synthesize.py · turn_start | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/win.ogg` | synthesize.py · win | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v1/win.mp3` | synthesize.py · win | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/click.ogg` | synthesize.py · click | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/click.mp3` | synthesize.py · click | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/cutin_item.ogg` | synthesize.py · cutin_item | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/cutin_item.mp3` | synthesize.py · cutin_item | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/emote.ogg` | synthesize.py · emote | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/emote.mp3` | synthesize.py · emote | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/error.ogg` | synthesize.py · error | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/error.mp3` | synthesize.py · error | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/match_found.ogg` | synthesize.py · match_found | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/match_found.mp3` | synthesize.py · match_found | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/ready.ogg` | synthesize.py · ready | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/ready.mp3` | synthesize.py · ready | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/select.ogg` | synthesize.py · select | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/select.mp3` | synthesize.py · select | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/toast.ogg` | synthesize.py · toast | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v1/toast.mp3` | synthesize.py · toast | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/bang_activate.ogg` | synthesize.py · bang_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/bang_activate.mp3` | synthesize.py · bang_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/bang_charge.ogg` | synthesize.py · bang_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/bang_charge.mp3` | synthesize.py · bang_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/bang_impact.ogg` | synthesize.py · bang_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/bang_impact.mp3` | synthesize.py · bang_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/cutin_swoosh.ogg` | synthesize.py · cutin_swoosh | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/cutin_swoosh.mp3` | synthesize.py · cutin_swoosh | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/hoa_activate.ogg` | synthesize.py · hoa_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/hoa_activate.mp3` | synthesize.py · hoa_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/hoa_charge.ogg` | synthesize.py · hoa_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/hoa_charge.mp3` | synthesize.py · hoa_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/hoa_impact.ogg` | synthesize.py · hoa_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/hoa_impact.mp3` | synthesize.py · hoa_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/loi_activate.ogg` | synthesize.py · loi_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/loi_activate.mp3` | synthesize.py · loi_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/loi_charge.ogg` | synthesize.py · loi_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/loi_charge.mp3` | synthesize.py · loi_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/loi_impact.ogg` | synthesize.py · loi_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/loi_impact.mp3` | synthesize.py · loi_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/moc_activate.ogg` | synthesize.py · moc_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/moc_activate.mp3` | synthesize.py · moc_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/moc_charge.ogg` | synthesize.py · moc_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/moc_charge.mp3` | synthesize.py · moc_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/moc_impact.ogg` | synthesize.py · moc_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/moc_impact.mp3` | synthesize.py · moc_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/phong_activate.ogg` | synthesize.py · phong_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/phong_activate.mp3` | synthesize.py · phong_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/phong_charge.ogg` | synthesize.py · phong_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/phong_charge.mp3` | synthesize.py · phong_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/phong_impact.ogg` | synthesize.py · phong_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/phong_impact.mp3` | synthesize.py · phong_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/skill_ready.ogg` | synthesize.py · skill_ready | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/skill_ready.mp3` | synthesize.py · skill_ready | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thach_activate.ogg` | synthesize.py · thach_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thach_activate.mp3` | synthesize.py · thach_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thach_charge.ogg` | synthesize.py · thach_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thach_charge.mp3` | synthesize.py · thach_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thach_impact.ogg` | synthesize.py · thach_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thach_impact.mp3` | synthesize.py · thach_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thuy_activate.ogg` | synthesize.py · thuy_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thuy_activate.mp3` | synthesize.py · thuy_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thuy_charge.ogg` | synthesize.py · thuy_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thuy_charge.mp3` | synthesize.py · thuy_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thuy_impact.ogg` | synthesize.py · thuy_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/thuy_impact.mp3` | synthesize.py · thuy_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/van_activate.ogg` | synthesize.py · van_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/van_activate.mp3` | synthesize.py · van_activate | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/van_charge.ogg` | synthesize.py · van_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/van_charge.mp3` | synthesize.py · van_charge | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/van_impact.ogg` | synthesize.py · van_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v1/van_impact.mp3` | synthesize.py · van_impact | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v1/match.ogg` | synthesize.py · match | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v1/match.mp3` | synthesize.py · match | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v1/menu.ogg` | synthesize.py · menu | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v1/menu.mp3` | synthesize.py · menu | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v1/victory.ogg` | synthesize.py · victory | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v1/victory.mp3` | synthesize.py · victory | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |

## A24 · Nhạc arcade v2

Giai điệu ngũ cung với âm sắc máy chơi game 16-bit, bass nảy, trống điện tử và chuông đồng. Sảnh 120 BPM, trận 100 BPM, chiến thắng 120 BPM. Điểm lặp giữ như v1. Sáng tác gốc, không lấy mẫu bên ngoài. Xem arcade/levels.json để kiểm tra mức âm.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| `music/v2/match.ogg` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v2/match.mp3` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v2/menu.ogg` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v2/menu.mp3` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v2/victory.ogg` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v2/victory.mp3` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |

## Cut-in arcade v2

Hai âm cut-in mới dùng sóng xung, trống và nhiễu lọc. Các âm khác sao chép nguyên vẹn từ v1.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| `sfx_ui/v2/click.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/click.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/cutin_item.ogg` | cutin/cutin.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/cutin_item.mp3` | cutin/cutin.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/emote.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/emote.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/error.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/error.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/match_found.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/match_found.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/ready.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/ready.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/select.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/select.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/toast.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_ui/v2/toast.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/bang_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/bang_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/bang_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/bang_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/bang_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/bang_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/cutin_swoosh.ogg` | cutin/cutin.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/cutin_swoosh.mp3` | cutin/cutin.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/hoa_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/hoa_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/hoa_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/hoa_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/hoa_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/hoa_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/loi_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/loi_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/loi_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/loi_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/loi_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/loi_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/moc_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/moc_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/moc_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/moc_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/moc_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/moc_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/phong_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/phong_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/phong_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/phong_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/phong_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/phong_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/skill_ready.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/skill_ready.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thach_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thach_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thach_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thach_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thach_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thach_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thuy_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thuy_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thuy_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thuy_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thuy_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/thuy_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/van_activate.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/van_activate.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/van_charge.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/van_charge.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/van_impact.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_skills/v2/van_impact.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |

## Bàn cờ v2 · Ngựa bị đá

Hai âm capture và capture_2 dùng tiếng gõ sứ, cao độ đi xuống từng bậc và tiếng vó chạm đất. Các âm khác giữ nguyên từ v1.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| `sfx_board/v2/bonus_turn.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/bonus_turn.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/capture.ogg` | capture/capture.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/capture.mp3` | capture/capture.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/capture_2.ogg` | capture/capture.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/capture_2.mp3` | capture/capture.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/combo_2.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/combo_2.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/combo_3.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/combo_3.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/combo_4.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/combo_4.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/dice_roll.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/dice_roll.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/dice_roll_2.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/dice_roll_2.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/home.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/home.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/home_bonus.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/home_bonus.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/hop_1.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/hop_1.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/hop_2.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/hop_2.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/hop_3.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/hop_3.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_pickup.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_pickup.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_pickup_2.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_pickup_2.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_respawn.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_respawn.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_use.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/item_use.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/lose.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/lose.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/spawn.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/spawn.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/trap_trigger.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/trap_trigger.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/turn_start.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/turn_start.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/win.ogg` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v2/win.mp3` | synthesize.py v1 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |

## Nhạc v3 · SPIN

Bản match phối trực tiếp từ MP3 instrumental do chủ dự án cung cấp, đoạn khoảng 13,205–105,259 giây. Tác phẩm SPIN của Kroi. Người dùng xác nhận quyền chuyển thể và dùng trong game thương mại ngày 19/12/2026. Không có văn bản giấy phép kèm theo. Xác nhận này chỉ áp dụng cho dự án, không cấp phép tái phân phối riêng. URL tham chiếu https://youtu.be/BhkPgfZkZ04. Dùng spin/spin.py với đường dẫn MP3 để dựng lại. Nhạc sảnh và chiến thắng giữ nguyên từ v2.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| `music/v3/match.ogg` | SPIN instrumental + spin/spin.py | Kroi, phối lại bằng Codex | Chủ dự án xác nhận quyền chuyển thể và dùng trong game thương mại |
| `music/v3/match.mp3` | SPIN instrumental + spin/spin.py | Kroi, phối lại bằng Codex | Chủ dự án xác nhận quyền chuyển thể và dùng trong game thương mại |
| `music/v3/menu.ogg` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v3/menu.mp3` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v3/victory.ogg` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v3/victory.mp3` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |

## Nhạc v4 · Vườn sớm

Bản match sáng tác mới, 36 ô nhịp 4/4, 90 BPM, lặp từ 0 đến 96 giây. Dây gảy, sáo, gõ gỗ và tiếng chim được tổng hợp bằng NumPy. FFmpeg mã hóa âm thanh. Không sử dụng âm thanh từ SPIN. Giữ nguyên menu và victory.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| `music/v4/match.ogg` | farm/farm.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v4/match.mp3` | farm/farm.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v4/menu.ogg` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v4/menu.mp3` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v4/victory.ogg` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `music/v4/victory.mp3` | arcade/arcade.py | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |

## Bàn cờ v3 · Tiếng móng ngựa

[6 horses gallop.wav](https://freesound.org/people/bruno.auzet/sounds/527430/) của bruno.auzet, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Bản thu ngoài trời ở Palmyre, Syria năm 2007. Tệp 527430-hq.mp3 lấy từ https://cdn.freesound.org/previews/527/527430_11519060-hq.mp3. hooves/extract.py cắt tại 7,192 s, 7,580 s và 7,987 s, lọc, tạo biên độ giảm dần và chuẩn hóa. hooves/preview.mp3 lặp ba mẫu để nghe thử.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| `sfx_board/v3/bonus_turn.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/bonus_turn.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/capture.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/capture.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/capture_2.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/capture_2.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/combo_2.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/combo_2.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/combo_3.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/combo_3.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/combo_4.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/combo_4.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/dice_roll.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/dice_roll.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/dice_roll_2.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/dice_roll_2.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/home.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/home.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/home_bonus.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/home_bonus.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/hop_1.ogg` | Freesound 527430 | bruno.auzet | CC0 |
| `sfx_board/v3/hop_1.mp3` | Freesound 527430 | bruno.auzet | CC0 |
| `sfx_board/v3/hop_2.ogg` | Freesound 527430 | bruno.auzet | CC0 |
| `sfx_board/v3/hop_2.mp3` | Freesound 527430 | bruno.auzet | CC0 |
| `sfx_board/v3/hop_3.ogg` | Freesound 527430 | bruno.auzet | CC0 |
| `sfx_board/v3/hop_3.mp3` | Freesound 527430 | bruno.auzet | CC0 |
| `sfx_board/v3/item_pickup.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/item_pickup.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/item_pickup_2.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/item_pickup_2.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/item_respawn.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/item_respawn.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/item_use.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/item_use.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/lose.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/lose.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/spawn.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/spawn.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/trap_trigger.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/trap_trigger.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/turn_start.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/turn_start.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/win.ogg` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |
| `sfx_board/v3/win.mp3` | Bàn cờ v2 | OpenAI Codex | Gốc A24, thương mại, miễn ghi công |

## A26 · Âm lên cấp

audio.sfx_ui_levelup dùng chung hai tệp với audio.sfx_ui v3. Chỉ phát một lần qua clip level_up. Các âm khác của v3 giữ nguyên từng byte từ v2.

| Tệp trong audio/ | Nguồn | Tác giả | Quyền sử dụng |
|---|---|---|---|
| sfx_ui/v3/level_up.ogg | A26/chime.py · NumPy và FFmpeg | OpenAI Codex | Gốc, thương mại, miễn ghi công |
| sfx_ui/v3/level_up.mp3 | A26/chime.py · NumPy và FFmpeg | OpenAI Codex | Gốc, thương mại, miễn ghi công |


## T624 - audio.music v5

"Hyperfun" — Kevin MacLeod (incompetech.com). Licensed under Creative Commons: Attribution 4.0 https://creativecommons.org/licenses/by/4.0/ Edited and looped for Cờ Cá Ngựa.

[Track and attribution](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1400038 (Hyperfun, Kevin MacLeod); docs/assets/CODEX_PROMPT_AUDIO.md (A24)) | [Original MP3](Hyperfun.mp3) | [License](https://creativecommons.org/licenses/by/4.0/)

Menu and match OGG/MP3: original recording ISRC USUAN1400038. 200 BPM, unchanged pitch and tempo. Stereo 44100 Hz. Source sample ranges below are start inclusive and end exclusive after decoding with FFmpeg 9.0.2.

| Track | Source samples | Bars | Runtime loop (s) | OGG / MP3 LUFS |
|---|---|---|---|---|
| menu | 636140 to 4446380 | 72 | 0.12 to 86.52 | -16.0 / -16.4 |
| match | 5187260 to 9420860 | 80 | 0.12 to 96.12 | -16.0 / -16.4 |

75 ms raised-cosine crossfade into the audio preceding the first beat. Gain normalization and soft peak control. 5292 samples of cyclic padding on each side. Vorbis q3 and MP3 112 kbps. Hyperfun_v5 contains two-pass previews and eight-second join checks derived from the OGG loops.

Victory OGG/MP3 are identical to v4. Original OpenAI Codex music, commercial use without attribution.
