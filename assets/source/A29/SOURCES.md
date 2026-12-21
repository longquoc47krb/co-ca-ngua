# A29 — Băng dùng vật phẩm

## Nguồn

Khung, vòng và cánh được tạo mới bằng OpenAI ImageGen cho dự án. Bảng gốc là art.png. Năm thư mục theo độ hiếm chứa 35 lớp PNG riêng. Cánh phải đã lật sẵn. Quầng sáng, tia và hạt được dựng bằng Canvas. Các viên ngọc dùng lại tranh gốc của dự án ở assets/source/A27/v2, lần lượt từ first_kick, first_finish, double_kick, triple_kick và penta_kick. Xem hồ sơ nguồn A27 v2. Không dùng hình thương hiệu ngoài.

Năm âm hiệu gốc được tổng hợp từ dao động sin, quét cao độ, họa âm và nhiễu lọc. Không dùng mẫu thu, giọng nói hay nhạc của bên thứ ba. WAV mono PCM 24 bit, 44,1 kHz. listen.mp3 nối năm bậc từ Thường đến Huyền thoại để nghe thử. audio.csv ghi phép đo sau giải mã hai định dạng phát hành.

## Đóng gói và kiểm tra

Mỗi atlas 1452 × 1636, đệm 4 px trở lên, giữ nguyên kênh alpha sau nén. Không cắt mép frame, không đổi itemLayout.json. Tâm vòng tối để game ghép ảnh tròn. Ảnh vật phẩm, tên và bàn cờ chỉ xuất hiện trong bản xem thử.

| Bậc | WebP + JSON (byte) | Vật phẩm thử |
|---|---:|---|
| common | 261340 | Máy Dò Bẫy |
| uncommon | 261820 | Mắt Tiên Tri |
| rare | 304170 | Xích Cấm Túi |
| epic | 292634 | Thảm Bay |
| legendary | 303232 | Túi Thần Tài |

Gói audio 94002 byte. Kiểm tra Chromium qua Chơi với máy, chạm tiêu đề bảy lần, thêm vào túi và dùng. Cả năm lần ghi nhận đúng tên và bảy lớp không dùng CSS dự phòng. requests.json ghi phản hồi tải. Ảnh game-*.png là ảnh chụp trong trận tại các thời điểm khác nhau, có thể sau khi băng đã biến mất. board.png là nền trích từ trận thử nghiệm.

preview.png ghép lại từ atlas đã giải mã trên nền tối và nền bàn cờ, dùng Times New Roman để minh họa chữ tiếng Việt. Ở game-legendary.png, Chromium trên Windows hiển thị khoảng cách bất thường ở chữ “Thần”. Chữ do SVG của game vẽ. Đề nghị Claude Code thử ưu tiên Times New Roman hoặc font serif hỗ trợ đủ dấu tiếng Việt ở .item-banner .ann-stage text. Không cần đổi bố cục.
