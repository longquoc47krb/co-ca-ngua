# Cân bằng nhân vật V26 (đo trước khi chỉnh, kèm thử đề xuất)

Bot "vừa", 1 xúc xắc, **có vật phẩm**, luật Tốc chiến/Chuẩn như `sim-v2.ts` (8 nhân vật chia đều, ghế xáo đều). Lý tưởng: 4 người 25%, 2 người 50%. Khoảng tin cậy 95%: ±1,8 điểm (4 người, 5000 trận) và ±3,5 (2 người, 3000 trận). Đây là kết quả của bot, không phải của người.

Số liệu thô: `v26-4p-items.json`, `v26-2p-items.json` (hiện tại); `v26p1-*.json` (thử đề xuất).

## Hiện tại

| Nhân vật | 4 người | 2 người | Đá/trận (4p) | Thành công khi dùng KN | Δ lợi thế (KN / nền) |
|---|---:|---:|---:|---:|---:|
| Hỏa | **37,5** | 55,3 | 32,8 | 99,9% | 42,9 / 20,7 |
| Vân | **32,4** | **62,9** | 28,5 | 50,1% | 24,1 / 17,4 |
| Phong | 27,7 | 52,8 | 29,4 | 66,7% | 27,1 / 16,8 |
| Thạch | 26,7 | 52,9 | 21,2 | 24,9% | 16,5 / 13,7 |
| Thủy | 23,3 | **40,8** | 23,3 | 33,8% | 18,7 / 12,8 |
| Mộc | **18,4** | 48,4 | 23,4 | 28,0% | 9,0 / 10,8 |
| Lôi | **17,2** | 44,0 | 22,9 | 30,6% | 6,0 / 8,4 |
| Băng | **16,8** | 42,8 | 26,6 | 38,8% | 7,2 / 7,8 |

Người đi đầu thắng 25,7% (4p) và 52,8% (2p): lợi thế đi trước nhỏ. Không trận nào kẹt.

## Thử một bộ chỉnh (chỉ hồi chiêu và năng lượng, ghi đè trong mô phỏng)

`COOLDOWN=skill.flame_dragon_rush=7,skill.fate_tune=8,skill.frost_domain=3,skill.chain_lightning=4,skill.root_zone=4`
`ENERGY=skill.flame_dragon_rush=75,skill.fate_tune=50,skill.frost_domain=25,skill.chain_lightning=30,skill.root_zone=35`

| Nhân vật | 4p trước → sau | 2p trước → sau |
|---|---|---|
| Hỏa | 37,5 → 35,4 | 55,3 → 53,1 |
| Vân | 32,4 → **27,0** | 62,9 → 61,1 |
| Phong | 27,7 → 28,8 | 52,8 → 54,1 |
| Thạch | 26,7 → 27,9 | 52,9 → 49,9 |
| Thủy | 23,3 → 23,4 | 40,8 → 43,7 |
| Mộc | 18,4 → 21,3 | 48,4 → 42,4 |
| Lôi | 17,2 → 16,7 | 44,0 → 49,6 |
| Băng | 16,8 → 19,4 | 42,8 → 46,1 |

Độ lệch chuẩn giữa 8 nhân vật: 7,0 → 5,6 (4p), 7,0 → 5,7 (2p). Mẫu sau chỉnh nhỏ hơn (2500 và 1500 trận, ±2,5 và ±5), nên chênh dưới ~3 điểm (4p) hoặc ~7 điểm (2p) chưa đủ chắc.

## Kết luận

- Chỉnh số (hồi chiêu, năng lượng) đủ để hạ **Vân**; hầu như không đụng **Hỏa** (số lần dùng kỹ năng gần như không đổi: 10,7 → 10,2 lần/trận) vì năng lượng của Hỏa dồi dào nhờ đá nhiều. Hỏa cần chỉnh cơ chế.
- **Lôi, Băng, Mộc** có hiệu ứng khống chế/hút năng lượng nhưng "Δ lợi thế" thấp hơn cả lúc không dùng kỹ năng (Lôi 6,0 so với 8,4): kỹ năng đang tốn lượt mà không đổi được thế trận. Chỉnh số chỉ cải thiện một phần (Băng, Mộc tăng ~3 điểm, Lôi không đổi ở 4 người).

## Đã áp dụng vào `skills.json` (đo lại với số liệu thật)

Vân: hồi chiêu 6→8, năng lượng 40→50. Băng: hồi chiêu 4→3, năng lượng 30→25, hút năng lượng 6/4/2→8/6/3. Mộc: hồi chiêu 5→4, năng lượng 40→35. Lôi: hồi chiêu 5→4, năng lượng 35→30, lùi 4/3/3→5/4/3. Số liệu: `v26a-4p-items.json` (3000 trận, ±2,2), `v26a-2p-items.json` (2000 trận, ±4,4).

| Nhân vật | 4p trước → sau | 2p trước → sau |
|---|---|---|
| Hỏa | 37,5 → 36,5 | 55,3 → 54,8 |
| Thạch | 26,7 → 27,4 | 52,9 → 50,4 |
| Phong | 27,7 → 26,1 | 52,8 → 53,4 |
| Vân | 32,4 → **25,4** | 62,9 → 59,6 |
| Thủy | 23,3 → 24,2 | 40,8 → 43,4 |
| Lôi | 17,2 → **22,3** | 44,0 → 46,4 |
| Mộc | 18,4 → 20,3 | 48,4 → 45,6 |
| Băng | 16,8 → 17,7 | 42,8 → 46,4 |

Độ lệch chuẩn giữa 8 nhân vật: 7,0 → 5,3 (4p), 7,0 → 5,2 (2p). Vân đã về mức lý tưởng, Lôi gần đạt. Còn lệch: **Hỏa** (+11,5 ở 4p), **Băng** (−7,3), **Mộc** (−4,7). Thay đổi hút năng lượng của Băng chưa đủ; Hỏa cần chỉnh cơ chế (xem phần đề xuất ở trên).
