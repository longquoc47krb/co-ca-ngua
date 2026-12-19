# Cân bằng hệ vật phẩm: kết quả mô phỏng (T518)

Công cụ: `pnpm --filter @ccn/engine sim:items <số trận> <2|3|4> [easy|medium] [nhân vật 0|1]` (`packages/engine/test/sim-items.ts`). Mỗi seed chạy hai lần, **có và không vật phẩm** (cùng seed, cùng bot), để đo tác động riêng của vật phẩm. Thử cấu hình mà không sửa dữ liệu: `CFG=pity.guaranteedDraftAfterTurns=12,antiSnowball.leadGap=10 …`.
Luật Nhanh, 1 xúc xắc, không nhân vật. Chưa chạy 10.000 trận mỗi cấu hình và chưa mô phỏng khi bật nhân vật, nên con số dưới đây có sai số (xem cột n).

## Kết quả cấu hình hiện tại

| Chỉ số | Kết quả | Nhận xét |
|---|---|---|
| Kẹt trận | 0 trong mọi lần chạy | ổn |
| Thắng theo ghế (400 trận, bot easy, 4 người) | 23.3 / 25.3 / 26.5 / 25.0 % | trong sai số, không lệch ghế |
| Ô nhặt mỗi ghế mỗi trận (4 người) | 15.3–15.8 | 8 ô đối xứng đúng như thiết kế |
| Độ hiếm theo hạng (4 người, hiếm+) | hạng 1: 14.9% → hạng 4: 50.6% | catch-up theo hạng hoạt động |
| Độ hiếm theo mức hỗ trợ | mức 0: 19% → mức 3: 50% | đúng chiều |
| Số vòng lặp trận có vật phẩm | +15% lượt (4 người) | chấp nhận được |

## Vấn đề phát hiện

**1. Vật phẩm đang làm người dẫn đầu mạnh hơn (snowball) khi bot chơi tốt.** Đo bằng "người dẫn đầu giữa trận thắng chung cuộc" (bot medium):

| | Đối chứng (không VP) | Có VP, cấu hình hiện tại | n |
|---|---|---|---|
| 2 người | 77.2% | **81.3%** | 1500 |
| 4 người | 52.8% | **59.6%** | 500 |

Chênh lệch nằm ngoài sai số (≈ ±1% và ±2.2%). Với bot easy thì không thấy vì bot không dùng vật phẩm hiệu quả. Hệ catch-up cho người thua đồ hiếm hơn, nhưng người dẫn đầu dùng đồ tốt hơn nên bù không đủ.

**2. Pity phát quá nhiều.** 34 trong 100 draft mỗi trận 4 người là draft bảo đảm của Pity (35%); chỉ 5 lượt không nhặt là kích hoạt. Ô trên bàn lẽ ra là nguồn chính. Mỗi người nhận ~24 lượt chọn mỗi trận trong khi túi chỉ 3 ô: 16 lần phải bỏ qua và 10 lần phải thay đồ.

## Cấu hình đã thử (bot medium)

| Cấu hình | Dẫn đầu thắng 2 người (n=1500) | Dẫn đầu thắng 4 người (n=500) | Draft/trận 4 người |
|---|---|---|---|
| Hiện tại | 81.3% | 59.6% | 100 |
| Nới Pity (12 lượt, cooldown 6, điểm bù sau 6) | 81.6% | 56.0% | 74 |
| **Anti-snowball mạnh hơn** (`leadGap` 10, `rareMultiplier` 0.6, `highRarityMultiplier` 0.3) | **79.3%** | **53.8%** | 100 |
| Cả hai | 85.9% (tệ hơn) | 55.2% | 76 |
| Anti-snowball mạnh + Pity vừa (8 lượt, cooldown 4, điểm bù sau 4) | 80.8% | **50.2%** | 85 |
| (đối chứng không VP) | 77.2% | 52.8% | – |

Cả hai nới Pity ở mức 12/6/6 làm xấu đi trận 2 người, vì lúc đó người đứng sau ít được hỗ trợ hơn.

## Đề xuất (ĐÃ ÁP DỤNG 2026-12-19, `ENGINE_VERSION` 14)

1. Anti-snowball: `leadGap` 20 → 10, `rareMultiplier` 0.8 → 0.6, `highRarityMultiplier` 0.5 → 0.3. Giảm snowball rõ rệt nhất ở cả 2 và 4 người.
2. Pity vừa phải: `guaranteedDraftAfterTurns` 5 → 8, `compensationCooldownRounds` 3 → 4, `bonusAfterTurns` 3 → 4. Giảm draft bảo đảm từ 34 xuống ~18 mỗi trận mà vẫn hỗ trợ người thua.
3. Sau khi áp dụng phải tăng `ENGINE_VERSION` (đổi cấu hình làm đổi kết quả phát lại) và chạy lại mô phỏng ≥ 5.000 trận mỗi chế độ, kèm trận có nhân vật, trước khi tuyên bố cân bằng.

## Chưa đo / hạn chế
- 3 người chỉ có bản chạy với bot easy (ghế g0 lệch nhẹ 36/33/31% cả ở đối chứng, không do vật phẩm).
- Chưa đo từng vật phẩm riêng (tỉ lệ thắng khi dùng bị nhiễu vì người thắng chơi lâu hơn nên dùng nhiều hơn), chưa đo trận có nhân vật, chưa đo bot Hard.
- Bot dùng vật phẩm còn đơn giản; kết luận về snowball phụ thuộc chất lượng bot.

## Kết quả sau khi áp dụng (bot medium, người dẫn đầu giữa trận thắng chung cuộc)

| Chế độ | Đối chứng (không VP) | Có VP, trước chỉnh | Có VP, sau chỉnh | n |
|---|---|---|---|---|
| 2 người | 79.7% | 81.3% | **81.3%** (đối chứng cùng n: 79.7%) | 3000 |
| 3 người | 65.2% | – | 68.2% | 1000 |
| 4 người | 56.5% | 59.6% | **51.5%** | 1500 |
| 2 người, có nhân vật | 79.6% | – | 81.7% | 800 |
| 4 người, có nhân vật | 58.7% | – | 62.0% (nhiễu lớn) | 150 |

Nhận xét: ở 4 người, vật phẩm không còn làm người dẫn đầu mạnh hơn (thấp hơn cả đối chứng). Ở 2 và 3 người, người dẫn đầu vẫn hơn đối chứng khoảng 1.6–3 điểm: đã giảm so với trước nhưng chưa về 0. Draft từ Pity giảm từ 34 xuống 18 mỗi trận 4 người (tổng 100 → 85). Ghế vẫn công bằng (4 người: 25.3 / 25.2 / 23.9 / 25.6%). Không trận nào kẹt. **Vẫn chưa đủ dữ liệu để kết luận "cân bằng"**: n còn nhỏ ở bản có nhân vật, chưa chạy bot Hard, chưa đo từng vật phẩm.

## Lỗi tìm thấy khi mô phỏng có nhân vật
Bot chỉ nhìn góc nhìn đã che (bẫy của người khác). Có lần Phong Hành (`skill.wind_stride`) hợp lệ trong góc nhìn của bot nhưng bị trạng thái thật từ chối vì bẫy ẩn, `apply` ném `ILLEGAL_ACTION`. Ở server, bước đó trả `ok:false` và **trận do bot đi có thể đứng yên**. Đã sửa ở `MatchController.stepBot`: hành động bị từ chối được thay bằng nước an toàn (tung, đi, bỏ lượt, hoặc chọn vật phẩm tự động), có test trong `packages/match/test/match.test.ts`. Nguyên nhân gốc (Phong Hành không nhất quán giữa góc nhìn che và thật) chưa sửa: cần xem lại điều kiện hợp lệ của kỹ năng `stride` với bẫy ẩn.
