# A27 v2 — Hồ sơ bàn giao

15 sự kiện gồm 7 combo và 8 sự kiện đặc biệt. Không có placeholder trong năm gói đã phát hành. Tổng 1.332.389 byte tính cả hai định dạng âm thanh. sizes.csv liệt kê dung lượng và SHA-256 từng file runtime. layer-checks.csv ghi kích thước và dung lượng 210 lớp cùng 30 bản ghép. audio-check.csv đo 60 tệp sau giải mã.

## Hình ảnh

Ảnh concept do người dùng cung cấp làm tham chiếu. OpenAI ImageGen tạo sáu bảng thành phần mới theo PROMPTS.md. Không cắt banner từ concept, không trích tài nguyên game khác. Các chi tiết được tách từ bảng mới, cân chỉnh và lấy mẫu lại theo kích thước master. Độ phân giải gốc của từng chi tiết trong bảng thấp hơn kích thước master xuất. Cánh phải phản chiếu từ cánh trái. Quầng sáng, hạt và tia điện dựng bằng Canvas. Chữ Georgia chỉ dùng cho bản xem trước, không phân phối file font.

layers.json ghi thứ tự, rect và pivot theo canvas 1536×768. Mỗi sự kiện có PNG master, WebP nửa kích thước và ảnh ghép. 11 texture hạt riêng ở particles/. Game dùng atlas tám preset đã đăng ký. Ảnh preview.png và các contact sheet thể hiện bố cục mong muốn. Game hiện tại dùng atlas co giãn kèm huy hiệu riêng và chữ CSS. Các lớp rời, font serif và chuyển động từng cánh cần Claude Code tích hợp theo CLAUDE_INTEGRATION.md.

## Âm thanh

Giọng nữ tổng hợp từ [Kokoro-82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0), trộn af_heart 55% và af_bella 45%, phiên âm tiếng Anh, chỉnh cao độ và reverb. Không clone giọng người thật. Không phân phối model. Tiếng va chạm tự tổng hợp từ dao động điều tần, hợp âm, nhiễu lọc, âm trầm và tiếng kim loại. Không dùng mẫu nhạc ngoài. WAV 24-bit, mono 44,1 kHz. listen.mp3 là bản nghe thử lần lượt theo thứ tự pack, giọng 86%, SFX 48%, giọng vào sau 54 ms. Game điều khiển âm lượng qua bus riêng.

## Kiểm tra

Debug Panel Chromium với 15 ID ở 1366×768, 375×812, 844×390. Kiểm tra tiêu đề, tải atlas, hạt canvas, giảm chuyển động và VICTORY khi bỏ các ID A27 khỏi phản hồi manifest thử nghiệm. Xem debug-checks.json. Ảnh debug.png, portrait.png, landscape.png chụp DREAM CRUSHER sau khi bỏ hướng dẫn và ẩn nút debug. Trình duyệt khởi chạy cả voice và SFX. Chưa kiểm thử trên điện thoại vật lý hoặc nghe đánh giá trên loa. Các kiểm thử này dành cho atlas runtime, chưa bao gồm renderer nhiều lớp mới.
