# Roadmap

MVP = **M0 → M4**: PvE, hot-seat, PvP online, nhân vật có kỹ năng, vật phẩm. M5–M6 là đưa lên production.

Mỗi milestone kết thúc bằng một bản chạy được và qua toàn bộ kiểm thử. Không milestone nào chờ asset: placeholder luôn đủ để chơi.

## Đã có (V1)
Engine luật Chuẩn Việt + Nhanh, bot Easy/Medium, phòng online server-authoritative (mã mời, reconnect, timeout, bot thay thế), tài khoản khách + mã khôi phục, bàn 3D, PWA.

## M0 — Ổn định nền (P0)
RNG không đoán được, replay có phiên bản, golden replay test, CI, commit baseline.
**Xong khi:** không suy ra được xúc xắc từ dữ liệu client nhận; một trận đã lưu phát lại ra đúng kết quả.

## M1 — Data-driven + Asset pipeline
`content`, `protocol`, `assets`; luật/bản đồ/theme thành JSON; renderer gọi asset bằng ID có placeholder.
**Xong khi:** game chơi như hiện tại khi manifest rỗng; thả một asset READY vào là thấy, không sửa gameplay.

## M2 — PvE và Local Multiplayer
`MatchController`, chơi không cần mạng, hot-seat 2–4 người, bot Hard, E2E test.
**Xong khi:** chơi trọn trận PvE và hot-seat khi server tắt.

## M3 — Nhân vật và kỹ năng
Effect Engine, state machine mở rộng, 4 nhân vật, bot dùng kỹ năng, mô phỏng cân bằng.
**Cần Owner trước khi bắt đầu:** bộ nhân vật và kỹ năng.
**Xong khi:** thêm kỹ năng mới từ op có sẵn chỉ sửa JSON; tỉ lệ thắng các nhân vật 45–55% trong mô phỏng 1v1.

## M4 — Vật phẩm → MVP
Ô/hộp vật phẩm, túi đồ, bẫy ẩn, lọc view và event theo người xem.
**Cần Owner:** danh sách vật phẩm.
**Xong khi:** client đối thủ không nhận được dữ liệu bẫy ẩn (có test); đủ 4 chế độ chơi với kỹ năng + vật phẩm.

## M5 — Production online
PostgreSQL, khôi phục trận sau restart, rate limit, log/metrics, Docker, triển khai, sao lưu.

## M6 — Hoàn thiện và phát hành
Hướng dẫn người mới, accessibility, tối ưu di động (tách bundle JS đang 760 kB), tích hợp asset APPROVED, playtest.

## Quyết định chờ Project Owner

| # | Câu hỏi | Đề xuất | Chặn |
|---|---|---|---|
| D1 | README nhắc GDD "Cờ Cá Ngựa Online thế hệ mới" nhưng file không có trong repo | Đưa vào `docs/GDD.md` | M3, M4 |
| D2 | Phong cách và định dạng: low-poly 3D (GLB, như đang ghi trong requests) hay chibi men sứ sprite 2D (bản thử của Codex tại `assets/source/study/preview.png`)? | Xem bản thử trước. Sprite đẹp hơn nhưng cần nhiều hướng hoặc khóa góc camera; GLB giữ camera xoay tự do. Chọn sprite thì phải sửa contract và requests | 9 request quân/nhân vật; ảnh hưởng cả asset đang làm |
| D3 | Bộ nhân vật, kỹ năng, vật phẩm, cách nhận vật phẩm | Theo GDD | M3, M4 |
| D4 | Thời lượng trận: mô phỏng 4 bot Easy trung bình ~890 lượt (Chuẩn Việt), ~490 lượt (Nhanh) | Thêm chế độ 2 quân/người trước khi thêm kỹ năng | M3 |
| D5 | Nơi triển khai và ngân sách | Một VPS, Docker Compose | M5 |
