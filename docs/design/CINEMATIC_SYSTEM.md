# Hệ thống cảnh tuyệt chiêu (Skill Cinematic)

Cảnh cut-in 1,65 giây khi một kỹ năng nhân vật được dùng, chạy hoàn toàn thời gian thực (CSS + canvas 2D), dùng lại chân dung cut-in có sẵn. **Không** dùng video.

## Nguyên tắc
- **Chỉ trình diễn.** Cảnh chạy khi sự kiện `skill_used` đã được máy chủ xác nhận và tới phần phát lại (`apps/web/src/playback.ts`). Không chạy khi đang chọn mục tiêu, khi hủy, khi hồi chiêu, khi mục tiêu sai hay máy chủ từ chối, vì những lúc đó không có sự kiện.
- **Không quyết định kết quả.** Kết quả đã nằm trong state của engine; cảnh chỉ đọc sự kiện. Mỗi máy tự chạy theo tốc độ của mình, không chờ hay làm chậm máy khác.
- **Không treo lượt.** Mỗi cảnh có giới hạn thời gian cứng (tổng thời lượng + 400ms), bấm vào cảnh hoặc "Bỏ qua" là kết thúc ngay nhưng hiệu ứng trên bàn cờ vẫn chạy.
- **Bẫy ẩn (Mộc).** Người khác không nhận `target` của bẫy (engine đã che trong `filterEvents`), nên cảnh không có điểm rơi và hạt không lộ vị trí.

## Cấu trúc (`apps/web/src/cinematic/`)
| Module | Vai trò |
|---|---|
| `bus.ts` | Bus sự kiện: `SKILL_ACTIVATED`, `CINEMATIC_STARTED`, `SKILL_IMPACT`, `CINEMATIC_COMPLETED`, `CINEMATIC_SKIPPED`, `STATUS_EFFECT_APPLIED` |
| `manager.ts` | `SkillCinematicManager` (dựng timeline, đặt mốc va chạm, skip, giới hạn cứng) + `AnimationQueue` (hàng đợi tuần tự, hủy được) + kho `useCinematic` |
| `CinematicOverlay.tsx` | Sáu lớp: làm tối · nền nguyên tố · đường tốc độ · chân dung · chữ · hạt & va chạm |
| `particles.ts` | `ParticleManager`: pool 360 hạt cố định, hiệu ứng va chạm riêng từng nguyên tố, chất lượng thích ứng |
| `camera.ts` | `CameraEffectManager`: nhấn nhẹ và rung ≤ 4px trong 260ms; tắt khi giảm chuyển động |
| `audio.ts` | `SkillAudioManager`: 5 tiếng (chuyển cảnh, kích hoạt, tích năng lượng, va chạm, không khí) tổng hợp bằng WebAudio |
| `settings.ts` | Chế độ, bật/tắt và âm lượng tiếng tuyệt chiêu (lưu `localStorage`, riêng từng máy) |

Kịch bản từng nhân vật nằm ở dữ liệu: `packages/content/packs/cinematics.json` (schema `cinematicSchema`): tên chiêu, nguyên tố, ba màu, nền, loại hạt, đường tốc độ, **timeline riêng** (5 mốc ms), thông số âm thanh, có hiện xúc xắc hay không.

## Timeline mặc định (tỉ lệ; manager co giãn tổng thành 2000ms, rút gọn 1200ms)
0–200 làm tối + nhấn khung · 200–550 chân dung từ trái, tên chiêu từ phải · 550–950 tích năng lượng (hạt hội tụ) · 950–1450 tung chiêu + va chạm (gọi hiệu ứng trên bàn cờ, rung nhẹ) · 1450–1650 mờ dần. Lôi có giai đoạn tung chiêu dài hơn (600ms).

## Ba chế độ (Menu → Cảnh tuyệt chiêu)
- **Đầy đủ** ≈ 1,65 giây.
- **Rút gọn** ≈ 0,74 giây (hệ số 0,45).
- **Tối giản**: không lớp phủ, chỉ hiệu ứng trên bàn cờ. Mặc định khi hệ điều hành bật "giảm chuyển động".
Bỏ qua bằng chạm vào cảnh hoặc nút "Bỏ qua". Tiếng tuyệt chiêu có công tắc và âm lượng riêng.

## Mỗi nguyên tố
| | Nền | Hạt | Va chạm |
|---|---|---|---|
| Phong | xoáy gió ngọc lam | vòng cung xoáy | luồng xoáy; xúc xắc xoay, hiện kết quả sau chỉnh |
| Thạch | địa tầng nâu hổ phách | mảnh đá hội tụ | các mảnh ghép thành khiên |
| Vân | sương ngọc trai | khối mây mềm | mây tỏa; xúc xắc cũ tan, xúc xắc mới xuất hiện |
| Lôi | bão tím, nhấp nháy | tia điện | tia sét từ trên đánh xuống + chớp (một khung) + sóng xung kích |
| Mộc | tán lá xanh | lá bay | rễ vươn lên từ mặt đất |
| Băng | băng giá xanh | bông tuyết | tinh thể sáu cạnh nở ra |
| Thủy | dòng nước chảy ngược (phải → trái) | vệt nước ngược | nước bắn + vệt dòng ngược |
| Hỏa | lửa đỏ cam | tàn lửa bay lên | hai cột lửa tại hai quân hoán đổi |

## Hiệu năng và tương thích
- Chỉ một canvas, hạt lấy từ pool cố định (không cấp phát trong vòng lặp), độ phân giải canvas ≤ 2×; tự giảm số hạt (×0,7 mỗi lần) khi 12 khung liên tiếp chậm hơn 26ms, hoặc khi game đã tụt "chất lượng đồ họa". Giảm chuyển động: hạt ×0,3, không rung, ẩn đường tốc độ.
- Vòng lặp, canvas và hạt được giải phóng khi cảnh kết thúc (overlay tháo khỏi DOM).
- Không có nhấp nháy mạnh: chớp của Lôi chỉ một khung, độ sáng ≤ 35%.
- **Chưa đo FPS trên thiết bị thật.** Mới kiểm tra bố cục ở 900×640 và 390×664 bằng trình duyệt giả lập GPU phần mềm (swiftshader), không đại diện cho 60 FPS.

## Asset còn thiếu (tùy chọn, hiện vẽ bằng code)
Chưa có yêu cầu nào chặn việc chạy. Nếu muốn nâng cấp, Codex có thể làm: nền năng lượng 8 nguyên tố dạng texture lặp; atlas hạt (lá, tuyết, tàn lửa, mảnh đá, giọt nước); sprite khung va chạm (impact frame); 5 tiếng × 8 nhân vật thay cho âm tổng hợp. Chưa thêm vào `ASSET_REQUESTS.json` vì chưa có quyết định của Project Owner.

## Bộ cut-in A21
Nhân vật khai báo `assets.cutinPose`; theme khai báo `cutinBgAtlas`, `cutinTitleAtlas`, `cutinImpactAtlas`. Frame nền và dải tên đặt theo ID nhân vật; frame va chạm là `<id>_0..7`. Atlas trắng được tô bằng màu trong `cinematics.json`.
