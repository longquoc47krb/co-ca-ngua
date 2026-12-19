# Prompt cho Codex — âm thanh trò chơi (A24)

Hiện toàn bộ âm thanh do code tổng hợp (`apps/web/src/sound.ts`, `apps/web/src/cinematic/audio.ts`), nghe đơn điệu. Chủ dự án muốn dùng file âm thanh thật. Codex được **tạo** (công cụ sinh âm thanh) hoặc **tìm** âm thanh có sẵn.

## Bản quyền (bắt buộc)
- Chỉ dùng âm thanh gốc do bạn tạo, hoặc nguồn **CC0 / giấy phép cho dùng thương mại không cần ghi công**. Không dùng CC-BY-NC, không rip từ game/phim/nhạc thương mại.
- Mỗi asset ghi trong `notes` của manifest: nguồn (URL hoặc công cụ + prompt), giấy phép, tác giả. Kèm `assets/source/A24/SOURCES.md` liệt kê từng tệp.
- Không giọng nói thật của người khác, không nhái thương hiệu (không âm hiệu của Liên Minh Huyền Thoại hay game khác).

## Kỹ thuật
- OGG (Vorbis) + MP3, 44.1 kHz, mono cho hiệu ứng, stereo cho nhạc. Mỗi âm một cặp tệp cùng tên: `<tên>.ogg` (role `main`) và `<tên>.mp3` (role `fallback`).
- Chuẩn hóa mức nghe: hiệu ứng đỉnh khoảng −3 dBFS, nhạc nền khoảng −16 LUFS; không clip, không tiếng click ở đầu/cuối (fade vài ms).
- Hiệu ứng ngắn: cắt sát, không để khoảng lặng dài. Ngân sách ghi trong từng request.
- Làm theo `docs/assets/ASSET_CONTRACT.md`, ghi `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`.

## Phong cách
Trò chơi cờ cá ngựa Việt Nam, đồ họa chibi men sứ ngà, viền đồng vàng, vui tươi, ấm. Âm thanh: gỗ, sứ, chuông đồng, trống nhỏ, sáo trúc; tránh âm điện tử khô. Kỹ năng theo nguyên tố nhưng vẫn cùng một bộ tính cách (không quá dữ dội, không gây giật mình).

## Bốn request (chi tiết trong `ASSET_REQUESTS.json`)

### `audio.sfx_board` — hiệu ứng bàn cờ (≤ 600 KB)
| Tên tệp | Khi nào | Độ dài |
|---|---|---|
| `dice_roll` | tung xúc xắc (lăn trên gỗ, kết thúc dứt khoát) | 0,8–1,2 s |
| `hop` | mỗi bước quân đi (vó/gõ gỗ nhẹ, 3 biến thể `hop_1..3`) | ≤ 0,15 s |
| `spawn` | quân ra chuồng | 0,5 s |
| `capture` | đá quân (va chạm + tiếc nuối vui) | 0,6–0,9 s |
| `home` | lên bậc chuồng | 0,6 s |
| `home_bonus` | lên bậc chuồng cao nhất, được thêm lượt | 0,9 s |
| `bonus_turn` | được thêm lượt | 0,7 s |
| `turn_start` | đến lượt bạn | 0,5 s |
| `trap_trigger` | giẫm bẫy | 0,6 s |
| `item_pickup` | nhặt hộp vật phẩm | 0,6 s |
| `item_use` | dùng vật phẩm | 0,5 s |
| `item_respawn` | hộp vật phẩm xuất hiện lại | 0,6 s |
| `combo_2`, `combo_3`, `combo_4` | Song Cước / Tam Cước / Liên Hoàn Cước, tăng dần độ rực | 0,8–1,5 s |
| `win`, `lose` | kết thúc trận | 2–3 s |

### `audio.sfx_ui` — giao diện (≤ 200 KB)
`click`, `select`, `error`, `toast`, `ready`, `match_found`, `emote`, `cutin_item` (băng vật phẩm lướt qua), mỗi âm ≤ 0,4 s (`match_found` ≤ 1 s).

### `audio.sfx_skills` — tuyệt chiêu 8 nhân vật (≤ 1,2 MB)
Mỗi nhân vật ba tệp: `<id>_charge` (dồn lực, 0,6–1 s), `<id>_activate` (tung chiêu, 0,6–1 s), `<id>_impact` (trúng đích, 0,6–1,2 s). Gốc nguyên tố:
`phong` gió xoáy sáo trúc · `thach` đá vỡ, trầm · `van` mây chuông gió, mơ màng · `loi` sét tím, điện giật có chuỗi · `moc` dây leo mọc, lá xào xạc · `bang` băng nứt, chuông pha lê · `thuy` nước tan rồi tụ lại · `hoa` rồng lửa gầm, bùng nổ.
Thêm chung: `cutin_swoosh` (dải chéo lướt vào), `skill_ready` (kỹ năng sẵn sàng).

### `audio.music` — nhạc nền (≤ 6 MB)
`menu` (sảnh, 60–90 s lặp liền mạch), `match` (trong trận, 90–120 s lặp liền mạch, nhịp vừa, không át tiếng hiệu ứng), `victory` (jingle 6–10 s). Loop phải ghép liền, không nghe điểm nối; ghi điểm lặp vào `meta.loopStart` và `meta.loopEnd` (giây).

## Ràng buộc từ game
- Một lượt có thể phát nhiều âm chồng nhau: giữ phần đầu của hiệu ứng rõ, tránh đuôi dài.
- Người chơi nghe hàng trăm lần: không chói, không lặp thành điệu gây mệt; riêng `hop` có 3 biến thể.
- Không chữ, không lời hát, không giọng nói.
- Nhạc có thể tắt riêng, nên nhạc nền không mang thông tin gameplay.
