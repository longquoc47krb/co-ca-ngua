# Giao Codex: nón lá hai mảnh

Nón v2 là một lớp đặt đè lên đầu: nằm phẳng như cái nắp, che mất tai, không có cảm giác đội.

![Nón v2 (cột 3)](wardrobe_fix/hat_v2.png)

Chia nón thành hai mảnh để đầu ngựa nằm giữa:

**`nón sau` → thân → áo → đầu → `nón trước` → biểu cảm**

| Asset | Gồm | Ghi chú |
|---|---|---|
| `piece.wardrobe.outfit_baba_back` (mới, v1) | nửa vành phía sau và mặt trong của nón, phần khuất sau đầu; quai nón phía xa nếu có | bị đầu và bờm che một phần |
| `piece.wardrobe.outfit_baba_front` (v3) | chóp nón và nửa vành phía trước, quai phía gần | khoét đúng hai chỗ cho tai |

## Dáng đội
- Nón **ngửa ra sau**, mép trước cao hơn mép sau, ngồi trên đỉnh đầu giữa và sau hai tai.
- **Hai tai phải thấy trọn**, đứng phía trước nón. Tai nằm trong lớp đầu (dưới `nón trước`), nên `nón trước` phải trong suốt đúng chỗ tai. Trên canvas 512: tai gần khoảng x 190–255, y 48–125; tai xa khoảng x 325–368, y 36–95. Đo lại theo cả 3 lớp đầu, lỗ khoét phải vừa cả ba.
- Không che mắt, lông mày: không pixel nón nào dưới y = 135 ở vùng x 250–390.
- Vành rộng vừa phải, khoảng 1,2–1,4 lần bề ngang đầu (v2 rộng quá).
- Hai mảnh khớp pixel, chỗ nối vành không hở, không so le.

## Kỹ thuật và kiểm tra
- Mỗi mảnh: PNG RGBA 512×512, anchor [0.5, 0.875], `main` và `tint_mask`, như các lớp khác.
- Ghép thử ở cỡ thật đủ 3 kiểu đầu, trên nền tối, và kèm 8 biểu cảm cho một kiểu đầu. Lưu vào `assets/source/wardrobe/`.
- Đặt vào `v3/` (nón trước) và `outfit_baba_back/v1/`, cập nhật `ASSET_MANIFEST.json` (`status: READY`), chạy `pnpm assets:validate`.
