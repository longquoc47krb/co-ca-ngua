# Luật chơi — bản nháp theo Project Owner

Ghi ngày 17/12/2026. **Luật đường đua, xúc xắc và bàn cờ đã vào game** (engine v3); cả bốn vật phẩm mới cũng đã làm; biểu cảm tự hiện theo trận chưa làm. Bộ luật này thay chế độ “Chuẩn Việt”. Cả “Chuẩn Việt” và “Nhanh” đều có bản 1 và 2 xúc xắc.

## Chung cho cả hai chế độ xúc xắc

- **Không luật cản:** quân đi ngang qua mọi quân khác.
- **Đá:** dừng đúng ô có một quân đối thủ thì quân đó về chuồng. Không có ô an toàn riêng.
- **Cặp quân:** một ô chứa tối đa hai quân cùng màu, và cặp đó không bị đá. Đối thủ dừng vào ô có cặp thì đứng chung; quân đứng chung này vẫn bị quân khác đá.
- **Ra quân:** ô xuất quân đang có quân đối thủ thì đá.
- **Đá được quân thì tung tiếp** (cả “Nhanh” và hai chế độ xúc xắc). Cách hiểu đang dùng: không tính vào chuỗi ba lần; đá hai quân trong một lần tung vẫn chỉ thêm một lần tung.
- **Chuỗi thêm lượt:** lần thứ ba liên tiếp thì mất lượt.
- **Vào chuồng:** đi thẳng từ đường đua vào chuồng, không cần dừng ở cửa: điểm dư sau cửa thành số bậc, vượt quá bậc 6 thì không đi được. Quân đang đứng ở cửa đổ số mấy thì lên bậc đó. Trong chuồng leo từng bậc (đang ở bậc n cần đúng số n+1).
- **Thắng:** bốn quân chiếm bậc 6, 5, 4, 3.
- **Thời lượng:** không giới hạn.

## Chế độ 1 xúc xắc

- Ra quân bằng 1 hoặc 6.
- Ra 1 hoặc 6 được thêm lượt (trộn lẫn vẫn tính vào chuỗi ba lần).

## Chế độ 2 xúc xắc

- **Đi quân:** chọn đi hai nước riêng (hai quân, hoặc một quân đi lần lượt, được đá ở điểm dừng giữa), hoặc cộng tổng cho một quân.
- Chỉ dùng được một trong hai số thì đi số đó, bỏ số còn lại.
- **Ra quân:** khi ra đôi hoặc cặp 1 và 6. Tốn cả hai viên, chỉ ra một quân.
- **Thêm lượt:** khi ra đôi hoặc cặp 1 và 6 (vẫn tính vào chuỗi ba lần).
- **Lên chuồng:** dùng được tổng hai viên hoặc từng viên riêng, cho cả bước vào chuồng lẫn leo bậc (Owner chốt 18/12/2026, thay luật "chỉ tính tổng"). Đổ quá số bậc còn lại thì không đi được.

## Bàn cờ

- Chế độ 1 xúc xắc: bàn hiện tại, 48 ô đường đua.
- Chế độ 2 xúc xắc (cả “Chuẩn Việt” và “Nhanh”): bàn rộng hơn, **56 ô** đường đua; chuồng vẫn 6 bậc. Cần bản đồ mới, và có thể cần asset bàn mới từ Codex.

## Kỹ năng và vật phẩm với 2 xúc xắc

- Cộng điểm (“+1 xúc xắc”, Cỏ Non) áp dụng cho cả hai viên.
- Tung lại thì tung lại cả hai viên.

## Chế độ “Nhanh” 2 xúc xắc

Dùng cách đi, ra quân và thêm lượt của chế độ 2 xúc xắc; các luật khác của “Nhanh” giữ nguyên.

## Nhân vật và vật phẩm

Giữ việc có nhân vật và vật phẩm; Owner muốn **thêm nhân vật** và **đổi hoặc thêm vật phẩm**, sẽ mô tả sau. Bộ hiện có: [M3_CHARACTERS.md](M3_CHARACTERS.md), [M4_ITEMS.md](M4_ITEMS.md).

## Vật phẩm mới (đã vào game)

Cách hiểu đã chọn khi làm, chờ Owner xác nhận: Dây Thừng chỉ đổi quân đứng một mình trên ô, không nhặt hộp hay dính bẫy; Móng Sắt không lùi quá ô xuất quân; Chuông Ngủ không ru được quân có khiên hoặc đứng thành cặp; Túi Thần Tài ở chế độ 2 xúc xắc được chọn cả hai viên (nên chọn được ra đôi).

Giữ cả bốn món hiện có (Bùa Hộ Mệnh, Cỏ Non, Pháo Tép, Bẫy Chông) và cách nhận (hai hộp, dừng đúng ô, ngẫu nhiên, giữ tối đa 2, dùng một cái mỗi lượt). Thêm:

| Món | Hiệu ứng |
| --- | --- |
| Dây Thừng | Đổi chỗ một quân mình với một quân đối thủ phía trước, cách tối đa 12 ô |
| Móng Sắt | Đi lùi đúng số vừa tung, đá được quân phía sau |
| Chuông Ngủ | Một quân đối thủ không đi được trong lượt kế của họ |
| Túi Thần Tài | Tự chọn số cho lần tung này |

## Biểu cảm nhân vật (đã chốt, chưa làm)

Tự hiện theo diễn biến trận: vui, buồn, giận khi đá quân, bị đá, được thêm lượt, lên chuồng. Codex làm bộ hình.

## Giả định khi đưa vào game (chờ Owner xác nhận)

1. Ô xuất quân có quân của chính mình: đứng chung thành cặp. Có cặp đối thủ: đứng chung, không đá.
2. Cộng điểm không đổi việc “ra đôi”: thêm lượt và ra quân xét theo số tung thật.
3. Quân trong cặp cũng không bị kỹ năng đẩy lùi hay bẫy tác động.
4. “Nhanh” không dùng luật cặp quân: mỗi ô vẫn một quân.
