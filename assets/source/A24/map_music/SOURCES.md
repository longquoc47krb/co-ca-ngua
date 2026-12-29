# Nhạc bản đồ · A24 · 29/12/2026

Sáu bản nhạc không lời được tạo riêng cho Cờ Cá Ngựa bằng OpenAI Sound theo mô tả của dự án. Không dùng mẫu âm thanh, giọng, giai điệu tham chiếu hay bản ghi của bên thứ ba. Không sử dụng Hyperfun trong ba gói này.

## Nguồn và quyền sử dụng

Đầu ra gốc của tài khoản tạo nhạc, sử dụng theo điều khoản OpenAI áp dụng cho tài khoản dự án (https://openai.com/policies/terms-of-use/). Không phát hành theo CC0 hay gán giấy phép nhạc của bên thứ ba. File WAV không có hậu tố master là đầu ra ban đầu. Các tệp trạng thái đi kèm chỉ lưu nội bộ.

| Gói | Phối khí | Nhịp mục tiêu | Ô nhịp 4/4 | Chiến thắng |
|---|---|---:|---:|---:|
| music_thao_nguyen | Kèn đồng, dây và trống trên thảo nguyên đêm | 100 | 40 | 10 s |
| music_pho_viet | Jazz nhẹ với piano điện, bass và bộ gõ | 80 | 32 | 8,78 s |
| music_xuan_phu_quy | Đàn tranh, sáo, phách và trống đón Tết | 120 | 48 | 10 s |

## Xử lý

tempo.py phân tích nhịp bằng phổ. master.py dùng NumPy và FFmpeg của A24. Ghép chéo đẳng công suất một ô nhịp, giữ đệm tuần hoàn 4.410 mẫu mỗi đầu. Match lặp từ mẫu 4.410 tới trước mẫu 4.238.010 ở 44.100 Hz, tức 0,1 đến 96,1 giây. Victory phát một lần. Bản thắng Phố Việt bỏ 1,22 giây mở đầu. Bản thắng Thảo Nguyên thêm đuôi phản xạ ngắn.

WAV master stereo 44,1 kHz. Vorbis q2 và MP3 112 kb/s. levels.json ghi mức tích hợp, đỉnh thực, thời lượng, dung lượng và độ lệch mẫu tại điểm nối sau giải mã. Đã nghe thử đoạn nối và các câu kết. Chưa thử phối với hiệu ứng trong trận. Khi dựng lại cần đổi phiên bản đích để giữ nguyên các file phát hành.
