# Prompt cho Codex — làm lại hiệu ứng theo chất lượng MOBA (A22 + A23, phiên bản 2)

Chủ dự án muốn hiệu ứng **giống trong Liên Minh Huyền Thoại**. Bản v1 (vẽ SVG, mảng phẳng, viền mực, giống sticker) **không đạt**. Lấy phong cách và cách dựng lớp của hiệu ứng MOBA làm chuẩn chất lượng, nhưng vẽ nguyên bản: không chép, đồ lại hay trích xuất tài sản của Riot hay hãng khác.

## Thế nào là đạt
- **Vẽ raster, không phải SVG phẳng.** Dùng ảnh sinh hoặc vẽ tay có chuyển sắc mềm.
- **Nhiều lớp:** lõi rất sáng (gần trắng) → thân màu bão hòa → quầng mờ rộng → tia lửa / mảnh / hạt nhỏ bay rời.
- **Dấu trên mặt đất:** vòng phép hoặc vết nứt nằm dẹt dưới chân quân (nhìn chếch), có họa tiết dân gian Việt.
- **Có nhịp:** hiệu ứng một lần gồm lấy đà (2 khung) → bùng nổ (3 khung) → tan (còn lại). Hiệu ứng lặp phải có năng lượng cuộn chảy, không chỉ xoay một hình tĩnh.
- **Hình khối mạnh:** nhìn thoáng ở 80 px vẫn phân biệt được băng, nước, sét, lửa, gió, giáp, trói, câm lặng, ngủ.
- **Tương phản:** nền bàn sáng, nên quầng ngoài dùng màu đậm; chỉ lõi mới gần trắng.
- Không che mặt ngựa; giữa quầng duy trì để trống.

## Phạm vi
13 spritesheet: `vfx.aura_{frost,water,slow,silence,armor,sleep,reverse}`, `vfx.chain_bolt`, `vfx.trail_{fire,wind,speed}`, `vfx.hit_{cleanse,shield_break}`. Kích thước, số khung, fps, anchor giữ như `ASSET_REQUESTS.json`; ngân sách mới 400 KB (quầng, sét) và 300 KB (vệt, va chạm), WebP alpha thẳng.

## Hiệu ứng lúc dùng kỹ năng / vật phẩm (phát một lần trên quân)
Làm lại cùng chất lượng, giữ ID, khung và fps đang có trong manifest:
- **Kỹ năng:** `vfx.fx_{wind,stone,cloud,lightning,roots,ice,wave,fire}`.
- **Vật phẩm:** `vfx.fx_{talisman,grass,rope,bell,fortune}` (vật phẩm khác dùng chung 8 hiệu ứng nguyên tố ở trên).
- **Khiên:** `vfx.shield` (lặp, giữa trong suốt để thấy quân).

Tổng cộng 27 spritesheet, ngân sách 400 KB mỗi tệp cho nhóm này.

## Làm mẫu trước
Chỉ làm **`vfx.aura_frost`, `vfx.chain_bolt` và `vfx.fx_fire`** trước, kèm ảnh động `assets/source/A22/v2/preview.webp` đặt cạnh quân ngựa trên nền ô bàn cờ. Dừng lại chờ chủ dự án duyệt rồi mới làm phần còn lại.

## Giao
Thư mục `v2/`, cập nhật `ASSET_MANIFEST.json` (version 2), chạy `pnpm assets:validate`. Nguồn vào `assets/source/A22/v2/` và `assets/source/A23/v2/`.
