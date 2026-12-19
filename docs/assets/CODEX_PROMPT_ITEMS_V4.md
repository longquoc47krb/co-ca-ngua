# Prompt cho Codex — 26 vật phẩm mới (A27, `ui.item_art_v4`)

Đọc `docs/assets/ASSET_CONTRACT.md`, `docs/assets/ASSET_REQUESTS.json` (mục `ui.item_art_v4`), `docs/assets/CODEX_PROMPT_ITEMS_V3.md`, `assets/source/A18/ITEM_ART_STYLE.md`. Sản xuất vào `assets/runtime/ui/item_art_v4/{256,128}/<frame>.webp`, cập nhật `docs/assets/ASSET_MANIFEST.json`, chạy `pnpm assets:validate` trước khi chuyển `READY`. **Phong cách giống hệt `ui.item_art` / `ui.item_art_v3`** (stylized fantasy, ánh sáng viền, nền tối, một chủ thể lớn, viền/huy hiệu màu theo độ hiếm).

**Chỉ làm 26 frame dưới đây.** 10 vật phẩm còn lại của đợt này đã dùng lại ảnh cũ (hook_rope, fishing_net, incense, thorn_clamp, cool_water, firecracker_rat, storm_flag, khien_day, dragon_scale, giay_than_toc) — không làm lại.

| # | Frame / ID | Tên | Độ hiếm | Năng lượng | Hiệu ứng | Cơ chế |
|---|---|---|---|---|---|---|
| 1 | `spirit_leech` | Bình Hút Khí | uncommon | 15 | hút 20 năng lượng của chủ một quân đối thủ. | energy_steal |
| 2 | `soul_siphon` | Trận Hút Linh | epic | 30 | hút 10 năng lượng của mỗi đối thủ. | energy_steal |
| 3 | `thief_hand` | Bàn Tay Thần Trộm | legendary | 40 | cướp vật phẩm hiếm nhất trong túi của chủ một quân đối thủ. | item_steal |
| 4 | `chain_seal` | Xích Cấm Túi | rare | 20 | mọi đối thủ không dùng được vật phẩm trong lượt kế tiếp của họ. | item_lock |
| 5 | `whetstone` | Đá Mài Nâng Cấp | uncommon | 15 | nâng một bậc độ hiếm của vật phẩm yếu nhất còn lại trong túi. | item_upgrade |
| 6 | `alchemy_furnace` | Lò Luyện Bảo | epic | 30 | nâng một bậc độ hiếm của mọi vật phẩm còn lại trong túi. | item_upgrade |
| 7 | `twin_mirror` | Gương Nhân Bản | rare | 20 | sao chép vật phẩm hiếm nhất còn lại trong túi (tối đa hiếm ít gặp). | item_duplicate |
| 8 | `twin_box` | Hộp Song Sinh | epic | 30 | sao chép mọi vật phẩm còn lại trong túi (tối đa hiếm sử thi) cho tới khi đầy túi. | item_duplicate |
| 9 | `stone_wall` | Tường Đá | rare | 20 | dựng chướng ngại 3 ô liền nhau phía sau quân của bạn trong 3 vòng. | place_barrier |
| 10 | `reverse_clock` | Đồng Hồ Ngược | rare | 20 | một quân của bạn quay về chỗ đứng ở đầu lượt trước. | rewind_position |
| 11 | `time_thread` | Sợi Chỉ Thời Gian | epic | 30 | mọi quân của bạn quay về chỗ đứng ở đầu lượt trước (nếu chỗ đó còn trống). | rewind_position |
| 12 | `time_shackle` | Còng Thời Gian | rare | 20 | kỹ năng của mọi đối thủ hồi chiêu thêm 2 lượt. | cooldown_increase |
| 13 | `amber_crystal` | Tinh Thể Ngưng | rare | 20 | một quân của bạn ngưng đọng 2 lượt: bất động nhưng miễn nhiễm mọi tác động và không bị đá. | stasis |
| 14 | `eternal_amber` | Hổ Phách Vĩnh Cửu | epic | 30 | quân được chọn và các quân của bạn cách nó tối đa 3 ô ngưng đọng 2 lượt. | stasis |
| 15 | `hunt_mark` | Dấu Săn | common | 10 | đánh dấu một quân đối thủ 3 lượt; ai đá được nó nhận thêm 20 năng lượng. | mark_target |
| 16 | `war_spoils` | Chiến Lợi Phẩm | uncommon | 15 | lần đá kế tiếp của một quân của bạn (trong 3 lượt) nhận thêm 25 năng lượng. | on_capture_reward |
| 17 | `hunter_medal` | Huy Chương Săn Thủ | rare | 20 | lần đá kế tiếp của mỗi quân của bạn (trong 3 lượt) nhận thêm 25 năng lượng. | on_capture_reward |
| 18 | `portal_gate` | Cổng Dịch Chuyển | rare | 20 | đưa hai quân từ chuồng ra ô xuất quân, mỗi quân có khiên 1 lượt. | force_deploy |
| 19 | `split_blade` | Dao Chẻ Bước | uncommon | 15 | chia số điểm thành hai nước đi cho hai quân (làm tròn lên, xuống). | split_move |
| 20 | `twin_swords` | Song Kiếm Thuật | rare | 20 | chia số điểm thành hai nước đi, mỗi nước được cộng thêm 1 điểm. | split_move |
| 21 | `spy_glass` | Ống Nhòm Gián Điệp | common | 10 | xem túi vật phẩm của chủ một quân đối thủ. | reveal_inventory |
| 22 | `oracle_eye` | Mắt Tiên Tri | uncommon | 15 | xem túi vật phẩm của mọi đối thủ. | reveal_inventory |
| 23 | `trap_detector` | Máy Dò Bẫy | common | 10 | phát hiện bẫy của đối thủ trong 8 ô quanh các quân của bạn. | reveal_traps |
| 24 | `dowsing_rod` | Cần Dò Mạch | uncommon | 15 | phát hiện và phá mọi bẫy của đối thủ trên bàn. | reveal_traps |
| 25 | `flying_carpet` | Thảm Bay | epic | 30 | lượt này mọi quân của bạn đi xuyên quân cản và chướng ngại. | ignore_obstacles |
| 26 | `fate_dice` | Xúc Xắc Định Mệnh | epic | 30 | nhận ngẫu nhiên hồi 50 năng lượng, giảm 3 hồi chiêu, cộng 3 điểm hoặc thêm một lượt. | random_effect |

## Yêu cầu
- Mỗi vật phẩm một `webp` 256×256 (tối ưu 128×128), ≤ 300 KB, ID `item_art.<frame>`.
- Nhận diện được ở 32, 48, 64 px; silhouette khác hẳn các vật phẩm đã có.
- Cặp cùng cơ chế (vd `spirit_leech`/`soul_siphon`) có họa tiết gần nhau nhưng bản "mạnh" lớn/phức tạp hơn.
- Không chữ, số, watermark, logo. Kèm contact sheet và mục A27 trong `ITEM_ART_STYLE.md`.

## Bổ sung: `vfx.barrier_tile` — hiệu ứng tường chắn trên bàn
Đọc mục `vfx.barrier_tile` trong `docs/assets/ASSET_REQUESTS.json` (cùng định dạng `vfx.root_tile`: webp spritesheet 1024×512, lưới 4×2, 8 khung 8 fps lặp, nhìn thẳng từ trên, dán dẹt lên MỘT ô). Nội dung: khối tường đá thấp có rune / hàng rào gai, phong cách đồng bộ các vật phẩm `stone_wall` và `thorn_clamp`. Trong lúc chờ, game dùng khối đá tạm.
