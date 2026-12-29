# TEAM_2V2 · 7 âm báo
Nguồn gốc do OpenAI Sound tạo riêng theo mô tả sự kiện cho dự án, không dùng bản ghi bên thứ ba hay lời thoại. Quyền sử dụng đầu ra theo điều khoản OpenAI của tài khoản tạo âm thanh (https://openai.com/policies/terms-of-use/). Không gán giấy phép CC cho các bản ghi.

Tên tệp trùng mã sự kiện. WAV gốc 48 kHz, WAV master và bản phát hành 44,1 kHz stereo. master.py dùng NumPy và FFmpeg cục bộ của A24 để làm mềm đỉnh và chuẩn hóa theo EBU R128. levels.json ghi số đo sau giải mã. OGG Vorbis chính, MP3 dự phòng. Phát một lần và giữ kênh hiệu ứng dưới âm lượng lời bình.
