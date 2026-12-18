# Prompt cho Codex — giao diện cut-in giới thiệu kỹ năng (A12)

Đọc `docs/assets/ASSET_CONTRACT.md` (mục "Cut-in kỹ năng"), `docs/assets/ASSET_REQUESTS.json` rồi sản xuất vào `assets/runtime/`, cập nhật `docs/assets/ASSET_MANIFEST.json`. Chạy `pnpm assets:validate` trước khi chuyển `READY`.

## Cần giao (9 asset, từng cái giao được)

| Asset ID | Kích thước | Budget | Nội dung |
|---|---|---|---|
| `ui.cutin_frame` | 2048×512 | 400 KB | Khung dân gian Việt Nam, bảng tên để trống |
| `character.c01.cutin` Phong | 768×768 | 300 KB | gió: dải gió xoắn, lá tre, `#7fd6c2` |
| `character.c02.cutin` Thạch | 768×768 | 300 KB | đá: khối đá rêu, mảnh khiên đá, `#a89279` |
| `character.c03.cutin` Vân | 768×768 | 300 KB | mây: mây cuộn kiểu Đông Hồ, xúc xắc nhỏ, `#cfd8ea` |
| `character.c04.cutin` Lôi | 768×768 | 300 KB | sấm sét: tia sét, lôi văn, mây giông, `#b58cf0` |
| `character.c05.cutin` Mộc | 768×768 | 300 KB | cây: rễ quấn, lá đa, mầm non, `#6fbf5a` |
| `character.c06.cutin` Băng | 768×768 | 300 KB | băng: tinh thể, hơi lạnh, `#6fc4f2` |
| `character.c07.cutin` Thủy | 768×768 | 300 KB | nước: sóng cuộn kiểu Việt, vòng xoáy, `#3b7fd0` |
| `character.c08.cutin` Hỏa | 768×768 | 300 KB | lửa: ngọn lửa cách điệu, tàn lửa, `#f0663a` |

## Bố cục (game ghép, tỉ lệ theo khung)

```
┌──────────────────────────────────────────────┐
│ nhân vật   │  VÙNG CHỮ (game điền)           │  khung 2048×512
│ x 0–0.34   │  x 0.36–0.93, y 0.14–0.86       │
└──────────────────────────────────────────────┘
```

- **Khung:** sơn mài đỏ và vàng đồng, họa tiết trống đồng, mây xoắn, diềm kiểu tranh Đông Hồ. Vùng chữ **phẳng, tối**, chữ trắng đọc rõ; không vẽ chữ, không vẽ tên kỹ năng. Vùng nhân vật để thoáng. Nền ngoài khung trong suốt.
- **Ảnh nhân vật:** nửa người, nhìn sang phải, sắp ra chiêu; giữ đúng ngoại hình với `character.cNN.portrait` đã giao. Kèm biểu tượng nguyên tố và hiệu ứng đặc trưng (cột "Nội dung"). Đầu nằm trong 60% phía trên, thân cắt phẳng ở đáy ảnh (đáy sẽ sát đáy khung). Hiệu ứng không che mặt, không lấn quá 85% chiều ngang. Nền trong suốt.
- Mỗi nhân vật phải khác nhau rõ về màu và hình dạng hiệu ứng.
- Phong cách chung: chibi men sứ ngà, viền đồng vàng (`assets/source/STYLE_GUIDE.md`), đồng bộ với bộ asset đã giao.

Game đã ghép sẵn theo ID; thiếu cái nào thì dùng băng tạm bằng CSS, nên giao từng cái được. Không sửa code, không sửa file requests.
