# Tủ đồ ngựa

![15 cách ghép](./preview.png)

![Kiểm tra 64 px](./small.png)

Hàng từ trên xuống gồm bờm dài, bờm tết và bờm dựng. Cột từ trái sang phải gồm thân trần, khăn, áo đua, bà ba và giáp tre.

Ghép trên cùng canvas 512 × 512 với anchor [0.5, 0.875]. Tô từng lớp bằng tintPixels trước khi ghép. Dùng màu lông cho body và head, màu áo cho outfit. Độ đậm của bờm nằm trong ảnh xám. Nón dùng màu áo. Ghép body → outfit nếu có → head → outfit_baba_front nếu mặc bà ba → biểu cảm. Lật ngang toàn bộ sau khi ghép.

Nguồn gồm horse_base v1 của dự án, sheet.png và icons.png tạo bằng OpenAI ImageGen. Chạy node assets/source/wardrobe/pack.cjs từ gốc dự án để dựng bản nguồn và ảnh ghép. Script chỉ ghi trong thư mục nguồn.
