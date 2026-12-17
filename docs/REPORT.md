# Báo cáo tiến độ — Cờ Cá Ngựa chiến thuật

Cập nhật: 2026-12-17 · mã nguồn tại commit `4574cd7` (nhánh `main`)

## Tóm tắt

- **M0–M4 (phạm vi MVP) đã viết xong và chơi được:** đấu máy, chuyền máy (hot-seat), online có mã mời; có nhân vật, kỹ năng và vật phẩm.
- **Chưa phát hành được:** chưa triển khai lên đâu, repo chưa có remote (CI chưa chạy lần nào), chưa thử trên điện thoại.
- **Cần bạn duyệt:** bộ nhân vật và bộ vật phẩm đều là bản đề xuất.

## Tiến độ

| Mốc | Nội dung | Trạng thái | Commit |
|---|---|---|---|
| M0 | Xúc xắc không đoán được, phát lại trận, CI | Xong | `6b70928` |
| M1 | Luật, bản đồ, giao diện bằng dữ liệu; nạp asset theo ID | Xong | `f1a3386` |
| M2 | Chơi offline, hot-seat 2–4 người, bot Khó | Xong | `c7d92c9` |
| M3 | 4 nhân vật và kỹ năng | Xong phần code, nội dung chờ duyệt | `03af35f` |
| M4 | Hộp vật phẩm, 4 vật phẩm, bẫy ẩn | Xong phần code, nội dung chờ duyệt | `4574cd7` |
| M5 | Triển khai production | Chưa bắt đầu (chờ D5) | — |
| M6 | Hoàn thiện và phát hành | Chưa bắt đầu | — |

## Nội dung đang có

- **Luật:** Chuẩn Việt và Nhanh.
- **Bot:** Dễ, Vừa, Khó (online chỉ có Dễ và Vừa).
- **Nhân vật:** Phong, Thạch, May, Sấm — xem [M3_CHARACTERS.md](design/M3_CHARACTERS.md).
- **Vật phẩm:** Bùa Hộ Mệnh, Cỏ Non, Pháo Tép, Bẫy Chông — xem [M4_ITEMS.md](design/M4_ITEMS.md).

## Kiểm thử (lần chạy cuối, 2026-12-17)

| Kiểm tra | Kết quả |
|---|---|
| Typecheck | Đạt |
| Unit / integration | 60 test đạt |
| Playwright E2E (PvE, hot-seat, PWA offline) | 3 test đạt |
| Smoke server: trận online có nhân vật và vật phẩm qua socket thật | Đạt; không lộ bẫy, túi đồ hay RNG |
| Mô phỏng 500 trận mỗi luật (không vật phẩm) | Không trận nào kẹt |
| Kiểm tra asset | 11/11 asset trong manifest sẵn sàng |

Vật phẩm đã xem trên trình duyệt ở chế độ offline. Hình bẫy được kiểm bằng trạng thái dựng sẵn. Giao diện vật phẩm trong phòng online chưa được bấm thử trên trình duyệt.

## Số liệu

**Độ dài trận** (4 bot Vừa có kỹ năng, 200 trận):

| Luật | Không vật phẩm | Có vật phẩm |
|---|---|---|
| Chuẩn Việt | ~897 lượt | ~969 lượt |
| Nhanh | ~568 lượt | ~596 lượt |

**Cân bằng nhân vật** (đo ở M3, bot Vừa, 1v1, chưa có vật phẩm): tỉ lệ thắng 45,7–54,1%. Bên có kỹ năng thắng bên không có 68–77%, nên trong một trận hoặc ai cũng có nhân vật, hoặc không ai có.

**Sức mạnh bot** (một bot gặp ba, công bằng là 25%): Vừa gặp Dễ 28–31%, Khó gặp Vừa 31–33%.

**Dung lượng:** JavaScript chính 917 kB (257 kB sau gzip), vừa vượt ngưỡng cảnh báo 900 kB.

## Asset

- **Đang dùng của Codex:** bàn cờ, xúc xắc, hộp vật phẩm, nền, ba hiệu ứng, logo, icon HUD, huy hiệu ghế, icon ứng dụng.
- **Quân ngựa:** asset `piece.horse.base` v1 đã giao (READY); trong game đã dùng thay bản tạm.
- **Áo khoác:** asset chưa có (10 request `piece.horse.courier_*` ở `REQUESTED`); trong game tính năng chọn áo đã chạy, các màu đang tắt tới khi có sprite.
- **Còn `DRAFT`, chờ duyệt tên rồi mới giao:** hình và chân dung 4 nhân vật, icon kỹ năng, icon vật phẩm, bẫy. Game đang dùng emoji và hình dựng tạm.

## Giới hạn đã biết

- Chơi chung một máy: người ngồi cạnh thấy được bẫy và túi của người đang tới lượt.
- Chưa đo mạnh yếu giữa các vật phẩm, chưa đo cân bằng nhân vật khi có vật phẩm, chưa đo trận 3–4 người.
- Mọi số liệu cân bằng đến từ bot, chưa có người chơi thử ngoài.
- Server còn lưu bằng file JSON; restart là mất trận đang chơi (thuộc M5).
- `README.md` còn mô tả bản V1.

## Chờ Project Owner

| # | Việc | Đề xuất | Chặn |
|---|---|---|---|
| 1 | Duyệt tên và chỉ số nhân vật | Chơi thử rồi sửa trong JSON | T302, asset nhân vật |
| 2 | Duyệt vật phẩm và tần suất hộp | Giữ 2 hộp, sinh lại sau 16 lượt | T402, asset vật phẩm |
| D1 | Đưa GDD vào repo | `docs/GDD.md` | Đối chiếu nội dung M3, M4 |
| D4 | Rút ngắn trận | Thêm chế độ 2 quân mỗi người | — |
| D5 | Nơi triển khai và ngân sách | Một VPS, Docker Compose | M5 |

## Bước tiếp theo đề xuất

1. Chơi thử 2–3 trận, gồm một trận trên điện thoại, và duyệt mục 1, 2.
2. Giao Codex 10 áo khoác (vàng trước) và các asset được duyệt.
3. Quyết D4, D5 rồi bắt đầu M5.
