# Đo sức mạnh vật phẩm (V28)

Phương pháp: `packages/engine/test/item-power.ts`, 2 người, không nhân vật, bot mức vừa, không ô vật phẩm, tắt bù ngẫu nhiên (pity), chi phí năng lượng đặt bằng 0 để chỉ đo sức mạnh. Ghế A bắt đầu với 2 bản vật phẩm, ghế B không có gì; 1000 trận mỗi vật phẩm; đối chứng là cùng các seed không ai có vật phẩm (ghế A thắng 47,5%). Kết quả thô: `v28-item-power.txt`, `v28-item-power-*.json`.

Giới hạn: sai số 95% khoảng ±4,4 điểm phần trăm. Bot chỉ dùng được 26/64 vật phẩm trong bối cảnh này; 38 món còn lại (phần lớn cần bối cảnh: bẫy, túi đối thủ, vật phẩm khác, mục tiêu) chưa đo được bằng cách này.

## Đề xuất chi phí dùng (hiện theo độ hiếm: 10 / 15 / 20 / 30 / 40)

| Vật phẩm | Độ hiếm | Δ thắng | Hiện | Đề xuất |
|---|---|---|---|---|
| swap_jade | huyền thoại | +22,8 | 40 | 60 |
| wind_sandal | thường | +13,0 | 10 | 20 |
| tui_than_tai | huyền thoại | +11,1 | 40 | 45 |
| phu_song_nguoc | hiếm | +11,1 | 20 | 30 |
| song_than | sử thi | +9,9 | 30 | 35 |
| phu_ao_lua | hiếm | +6,1 (chỉ 0,87 lần dùng/2 bản) | 20 | 30 |
| phu_hat_lui | khá | +7,9 | 15 | 20 |
| phu_re_cuon | khá | +7,4 | 15 | 20 |
| phu_thuc_ngua | thường | +6,3 | 10 | 15 |
| compass | hiếm | +6,8 | 20 | 20 |
| heaven_seal | huyền thoại | +7,5 | 40 | 30 |
| gong_nang, phu_gieo_lai, straw_hat | khá | +4,7…+5,1 | 15 | 15 |
| phu_khien_men | thường | +3,8 | 10 | 10 |
| phu_dong_bang | hiếm | +3,8 | 20 | 15 |
| lucky_coin | khá | +3,5 | 15 | 12 |
| phoenix_feather | sử thi | +1,6 | 30 | 20 |
| ao_giap_vang, khoa_mieng, mirror, smoke_bomb | hiếm | 0 (đã dùng) | 20 | 12–15, hoặc buff hiệu ứng |
| time_lotus | huyền thoại | 0 (đã dùng 2 lần) | 40 | xem lại hiệu ứng trước khi chỉnh giá |

Chi phí hiện chỉ theo độ hiếm (`ENERGY.itemCost`); đổi theo từng món cần thêm trường `energyCost` tùy chọn cho vật phẩm.

## Cập nhật V29: bot đã biết dùng vật phẩm cơ chế mới

`bot.ts` → `judgeNew`: luật đơn giản cho hút năng lượng, cướp/khóa/nâng cấp/nhân đôi vật phẩm, miễn dịch đẩy/hổ phách, rào chắn, tăng hồi chiêu, đánh dấu, thưởng đá, xuất quân, tách nước đi, phá bẫy, xuyên chướng ngại, vật phẩm ngẫu nhiên. Mọi hành động đều qua `validateAction` trước khi gửi. Chưa định giá: tua lại vị trí (`rewind_position`), xem túi (`reveal_inventory`), dò bẫy không phá.
Số vật phẩm bot dùng được trong phép đo: 26 → 49 trên 64. Phép đo V29 có túi đệm (vật phẩm chỉ để xem) cho cả hai ghế; kết quả ở `v29-item-power.txt`.
Lưu ý: các món cướp/khóa/nâng/nhân đôi chỉ tác động lên túi đệm vô dụng nên Δ = 0 là do cách đo, không phải món vô dụng. Món chưa dùng được vì thiếu bối cảnh (nhân vật, bẫy, hiệu ứng xấu, hồi chiêu): incense, time_shackle, time_thread, reverse_clock, thunder_drum, hunt_mark, bua_thanh_tay, bua_pha_khien, dowsing_rod, trap_detector, spy_glass, oracle_eye, flying_carpet, giay_than_toc, binh_nang_luong.
Món mới đo thêm được: alchemy_furnace +8,5 (đề xuất 30 → 40), portal_gate +4,8 (giữ 20), stone_wall +5,5 (giữ 20), thorn_clamp +4,7 (giữ 15), twin_swords +4,6 / split_blade +3,9 (giữ), eternal_amber +3,5 (30 → 25), fate_dice −3,2 (30 → 20 hoặc buff).

## Đã áp dụng (V30): chi phí dùng riêng từng món

Trường `energyCost` của vật phẩm đã có sẵn (ghi đè giá theo độ hiếm), nên chỉ đổi dữ liệu trong `items.json`. Cột "Hiện" ở bảng đề xuất lấy theo độ hiếm; giá thật của nhiều món đã được đặt riêng từ trước, nên lần này chỉ chỉnh các món lệch:

| Vật phẩm | Cũ | Mới |
|---|---|---|
| swap_jade | 55 | 60 |
| phu_song_nguoc | 28 | 30 |
| phu_ao_lua | 15 | 25 |
| phu_dong_bang | 10 | 15 |
| gong_nang, phu_gieo_lai | 10 | 15 |
| phu_re_cuon | 15 (độ hiếm) | 20 |
| lucky_coin | 15 (độ hiếm) | 12 |
| alchemy_furnace | 30 (độ hiếm) | 40 |
| eternal_amber | 30 (độ hiếm) | 25 |
| fate_dice | 30 (độ hiếm) | 20 |
| ao_giap_vang, khoa_mieng | 20 (độ hiếm) | 15 |

Giữ nguyên: wind_sandal 20, tui_than_tai 50, song_than 38, phu_hat_lui 20, phu_thuc_ngua 20, compass 20, heaven_seal 30, phoenix_feather 20, mirror 15, smoke_bomb 15, time_lotus 30 (cần xem lại hiệu ứng, không phải giá). Chưa mô phỏng lại sau khi đổi giá.
