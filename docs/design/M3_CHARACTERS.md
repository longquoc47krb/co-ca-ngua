# Nhân vật và kỹ năng — tám nguyên tố

Owner duyệt ngày 18/12/2026. Dữ liệu nằm trong `packages/content/packs/characters.json` và `skills.json`.

| Nhân vật | Kỹ năng | Lúc dùng | Tác dụng | Hồi (lượt của mình) |
|---|---|---|---|---|
| Phong | Thuận Gió | Sau khi tung | cộng 1 vào xúc xắc. | 8 |
| Thạch | Giáp Đá | Trước khi tung | một quân của bạn không bị đá trong 2 vòng. | 2 |
| Vân | Mây Đổi | Sau khi tung | bỏ kết quả và tung lại. | 4 |
| Lôi | Sấm Giật | Trước khi tung | đẩy một quân đối thủ lùi 4 ô. | 6 |
| Mộc | Rễ Cuốn | Trước khi tung | giấu bẫy tại ô một quân của bạn. Đối thủ dừng ở đó bị lùi 6 ô. | 3 |
| Băng | Đóng Băng | Trước khi tung | một quân đối thủ đứng yên trong lượt kế của họ. | 3 |
| Thủy | Sóng Ngược | Sau khi tung | nước này đi lùi đúng số vừa tung, đá được quân phía sau. | 4 |
| Hỏa | Ảo Lửa | Trước khi tung | đổi chỗ một quân của bạn với một quân đối thủ ở phía trước, cách tối đa 14 ô. | 6 |

- Rễ Cuốn: đối thủ biết đã gài bẫy nhưng không biết ô nào.
- Đóng Băng không tác động quân có khiên hoặc đứng thành cặp. Ảo Lửa chỉ đổi quân đứng một mình trên ô.
- Nhân vật chỉ có chân dung; quân trên bàn là ngựa.

## Cân bằng
Owner đồng ý chỉnh ngày 18/12/2026: Ảo Lửa (và Dây Thừng) chỉ đổi với quân phía trước trong 12 ô; Rễ Cuốn hồi 3, lùi 6; Đóng Băng hồi 3; Ảo Lửa hồi 6, sau đó nới tầm Ảo Lửa lên 14 (Dây Thừng giữ 12).

Đo bằng `pnpm --filter @ccn/engine balance`.
