# Tasks

Trạng thái: `TODO` · `DOING` · `DONE` · `BLOCKED`. Chọn task `TODO` có P cao nhất và đủ phụ thuộc.

## M0 — Ổn định nền
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T001 | P0 | Roadmap, kiến trúc, Asset Contract, requests, script validate | — | DONE |
| T002 | P0 | Commit baseline đầu tiên | T001 | DONE |
| T003 | P0 | RNG ChaCha20 seed 256-bit, `seedHash` không dò được; test | — | DONE |
| T004 | P0 | Lịch sử trận lưu đủ để replay (`engineVersion`, `RuleConfig` gồm `stopOnFirstWinner`, ghế); hàm `replay()`; golden test | T003 | DONE |
| T005 | P1 | CI: test, typecheck, build, smoke, sim, assets:validate (chưa chạy trên GitHub: repo chưa có remote) | T002 | DONE |

## M1 — Data-driven + Asset pipeline
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T101 | P0 | `packages/content`: ruleset, map, theme dạng JSON + schema zod; engine đọc từ content | T004 | DONE |
| T102 | P0 | `packages/assets`: mapping, preload/lazy, cache theo version, placeholder, phát hiện thiếu, test | T001 | DONE |
| T103 | P1 | Phục vụ `assets/runtime` qua Vite (dev + build); cập nhật service worker | T102 | DONE |
| T104 | P1 | Board3D dùng AssetManager; hình procedural thành placeholder; bàn/xúc xắc GLB; quân sprite billboard tô màu bằng mask | T102, T101 | DONE |
| T105 | P1 | Atlas 2D + spritesheet; emoji HUD → Asset ID | T102 | DONE |
| T106 | P1 | `packages/protocol`: schema message dùng chung | — | DONE |
| T107 | P2 | Bỏ hằng số cứng còn lại (`48` trong Match.tsx, `getMap('san-dinh')`, màu ghế) | T101 | DONE |

## M2 — PvE và Local
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T201 | P0 | `MatchController` + tách phần điều phối thuần khỏi server | T106 | DONE |
| T202 | P0 | `LocalController`: PvE offline | T201 | DONE |
| T203 | P1 | Hot-seat 2–4 người | T202 | DONE |
| T204 | P2 | Bot Hard trong Web Worker | T202 | DONE |
| T205 | P1 | Playwright E2E một trận PvE | T202 | DONE |

## M3 — Nhân vật và kỹ năng
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T301 | P0 | State machine mở rộng + Effect Engine | T101 | DONE |
| T302 | P0 | Content nhân vật/kỹ năng (bản đề xuất, chờ Owner duyệt: `docs/design/M3_CHARACTERS.md`) | T301, D1, D3 | DONE |
| T303 | P1 | UI chọn nhân vật, dùng kỹ năng, chọn mục tiêu | T301 | DONE |
| T304 | P1 | Bot dùng kỹ năng + mô phỏng cân bằng | T302 | DONE |

## M4 — Vật phẩm
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T401 | P0 | Túi đồ, board object, lọc view + event theo ghế | T301 | DONE |
| T402 | P0 | Content vật phẩm (Owner đã duyệt: `docs/design/M4_ITEMS.md`) | T401, D3 | DONE |

## Giao diện mới (`assets/source/CLAUDE_UI_HANDOFF.md`)
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| UI-01 | P0 | Nền tảng: biến màu, nút, thẻ, modal, khung màn hình; request asset giao diện (`docs/assets/CODEX_PROMPT_UI.md`) | — | DONE |
| UI-02 | P0 | Chơi offline: 4 ghế, bảng chọn ghế, nút “Bắt đầu trận” luôn hiện | UI-01 | DONE |
| UI-03 | P1 | Màn chào và sảnh (chơi nhanh một chạm, tạo / vào phòng, hướng dẫn) | UI-01 | DONE |
| UI-04 | P1 | Tủ đồ ngựa và chọn nhân vật | UI-01 | DONE |
| UI-05 | P1 | Phòng chờ | UI-04 | DONE |
| UI-06 | P1 | Trong trận: bố cục dọc / ngang, thẻ người chơi gọn, camera vừa khung | UI-01 | DONE |
| UI-07 | P2 | Kết quả và hồ sơ | UI-01 | DONE |
| UI-08 | P0 | Kiểm thử và ảnh chụp (`docs/ui/screens/`) | UI-01–07 | DONE |
| UI-09 | P2 | Ghép tranh của Codex: nền sảnh, atlas icon, tranh sảnh, tranh chiến thắng, logo v2 (code đã gọi theo ID) | Asset của Codex | DONE |

## Cân bằng V2 và cảnh tuyệt chiêu
| ID | Ưu tiên | Việc | Trạng thái |
|---|---|---|---|
| BAL-V2 | P0 | Cân bằng 8 kỹ năng theo bảng V2 (hồi chiêu, Phong ±1, Lôi tầm 8, Mộc chọn ô/3 vòng/1 bẫy, Băng khóa lặp, Thủy/Vân không dùng ở lượt thưởng, Hỏa tầm 6), chống khống chế, không cộng dồn kỹ năng + vật phẩm, hồi chiêu khởi đầu 2; test `balance-v2.test.ts` | DONE |
| BAL-SIM | P1 | Mô phỏng bằng engine thật `test/sim-v2.ts` (win rate + khoảng tin cậy, hạng trung bình, đối đầu, ghế đi đầu); báo cáo `docs/balance/BALANCE_REPORT.md` | DONE |
| BAL-UI | P1 | UI kỹ năng: nút ±1, chọn ô đặt bẫy, số lượt chờ. Còn thiếu: nút Ready phát sáng/vòng hồi chiêu, xem trước vị trí, biểu tượng trạng thái trên quân | PARTIAL |
| BAL-AI | P2 | Bot: dùng kỹ năng V2 (Phong, Mộc, Hỏa). Chưa phải Skill Utility Score đầy đủ | PARTIAL |
| CIN-01 | P1 | Hệ thống cảnh tuyệt chiêu (`apps/web/src/cinematic/`, `cinematics.json`): 6 lớp, 8 nguyên tố, timeline riêng, 3 chế độ, bỏ qua, giảm chuyển động, âm thanh riêng; `docs/design/CINEMATIC_SYSTEM.md` | DONE (chưa đo FPS trên máy thật) |
| A17 | P1 | Codex: 8 icon Bùa không trùng (`ui.item_icon_atlas_c`, `docs/assets/CODEX_PROMPT_ITEM_ICONS_UNIQUE.md`) | REQUESTED |
| A20 | P1 | Codex: icon màu 8 kỹ năng nhân vật mới V3 (`ui.skill_art` v2, `docs/assets/CODEX_PROMPT_SKILL_ART_V3.md`); sau đó Claude đổi `presentation.art` | — | DONE |
| A21 | P1 | Codex: bộ cut-in riêng từng nhân vật (8 `character.cNN.cutin_pose`, `ui.cutin_bg_atlas`, `ui.cutin_title_atlas`, `vfx.cutin_impact_atlas`); prompt `docs/assets/CODEX_PROMPT_CUTIN_KIT.md` | A20 | DONE |
| T520 | P1 | Ghép bộ cut-in A21 vào `CinematicOverlay` (có dự phòng, tải lười theo nhân vật, đo ngân sách tải) | A21 | DONE |
| A22 | P2 | Codex: hiệu ứng trên quân (`vfx.aura_frost`, `vfx.aura_water`, `vfx.chain_bolt`, `vfx.trail_fire`, `vfx.trail_wind`, `ui.status_icon_atlas` v2); prompt `docs/assets/CODEX_PROMPT_VFX_V2.md` | - | DONE |
| T521 | P2 | Ghép asset A22 vào `Board3D` (data-driven qua theme, giữ bản vẽ bằng code làm dự phòng) | A22 | DONE |
| A23 | P2 | Codex: hiệu ứng vật phẩm trên quân (5 quầng trạng thái, `vfx.hit_cleanse`, `vfx.hit_shield_break`, `vfx.trail_speed`); prompt `docs/assets/CODEX_PROMPT_VFX_V2.md` | A22 | DONE |
| T522 | P2 | Ghép asset A23 theo trạng thái và loại hiệu ứng (data-driven) | A23 | DONE |

## Lời bình khi đá quân
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T523 | P1 | Combo Announcer: phát hiện ở engine, hàng đợi, băng, hiệu ứng, âm thanh, bảng thử, test | — | DONE |
| A27 | P2 | Codex: băng, huy hiệu, hạt, giọng đọc, tiếng hiệu ứng (`docs/assets/CODEX_PROMPT_ANNOUNCER.md`) | T523 | DONE |
| T525 | P1 | Renderer băng nhiều lớp A27 v2 | — | DONE |
| A28 | P1 | Codex: đóng gói `ui.announcer_layers_*` (15 atlas) từ `assets/source/A27/v2` | T525 | DONE |
| A29 | P2 | Codex: băng dùng vật phẩm, 5 bộ lớp theo độ hiếm + tiếng (`CODEX_PROMPT_ITEM_BANNER.md`); phần hiển thị trong game đã chạy bằng bản tạm | A28 | DONE |
| T524 | P2 | e2e `welcome.spec.ts` thiếu fixture `assets/source/welcome_farm/manifest.proposal.json` (lỗi có từ trước) | — | TODO |

## Phân công

**Claude Code** viết code (`apps/**`, `packages/**`, `scripts/**`, `ASSET_REQUESTS.json`). **Codex** làm asset (`assets/**`, `ASSET_MANIFEST.json`). **Project Owner** duyệt. Quy tắc ghi file: `docs/assets/ASSET_CONTRACT.md` §1. Claude cập nhật trạng thái ở đây; trạng thái asset của Codex lấy từ manifest.

## Codex — Asset
| ID | P | Asset | Phụ thuộc | Status |
|---|---|---|---|---|
| A01 | P1 | `piece.horse.base` (main + tint_mask) | — | DONE |
| A07 | P1 | `piece.horse.courier_yellow` (mẫu chuẩn, làm trước) | — | DONE |
| A08 | P2 | 9 áo còn lại `piece.horse.courier_*` (`assets/source/COURIER_HANDOFF.md`) | A07 | DONE |
| A09 | P2 | `piece.horse.emote_overlay` — một bộ nét mặt chung cho mọi ngựa (`docs/assets/CODEX_PROMPT_EMOTES.md`); code đã ghép sẵn | A08 | DONE |
| A10 | P3 | `vfx.fx_*` — 18 spritesheet hiệu ứng (`docs/assets/CODEX_PROMPT_FX.md`); code đã ghép sẵn, chưa có thì vẽ bằng code | — | DONE |
| A11 | P2 | `background.lobby`, `ui.navigation_atlas`, `ui.lobby_art`, `ui.victory_art`, `ui.logo` v2 (`docs/assets/CODEX_PROMPT_UI.md`) | — | DONE |
| A12 | P2 | `ui.cutin_frame` + `character.c01..c08.cutin` (`docs/assets/CODEX_PROMPT_CUTIN.md`); đã giao và ghép vào thẻ cut-in | — | DONE |
| A13 | P2 | `ui.item_icon_atlas_b` — 11 icon: `scroll` cho 8 Bùa kỹ năng + 10 vật phẩm mới (`docs/assets/CODEX_PROMPT_ITEMS.md`); chưa có thì dùng emoji dự phòng | — | DONE |
| A14 | P2 | `ui.status_icon_atlas` — 6 icon trạng thái: shield, sleep, slow, silence, cc_immunity, energy (`docs/assets/CODEX_PROMPT_ITEMS.md`) | — | DONE |
| A02 | P2 | `character.c01`–`c04.sprite` | O1 | CANCELLED |
| A03 | P2 | `character.c01`–`c04.portrait` | O1 | DONE |
| A04 | P2 | `ui.skill_icon_atlas` | O1 | DONE |
| A05 | P2 | `ui.item_icon_atlas` | O2 | DONE |
| A06 | P3 | `prop.trap` (GLB) | O2 | DONE |

## Claude Code — Ghép asset
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T501 | P1 | Quân ngựa chính thức đã chạy trong game; còn bỏ bản cắt tạm (`apps/web/public/placeholder`) | A01 | DONE |
| T502 | P2 | Ghép icon kỹ năng, icon vật phẩm, bẫy (đã ghép). Sprite nhân vật bỏ vì A02 bị hủy: nhân vật dùng chân dung và áo ngựa | A04–A06 | DONE |
| T503 | P2 | Hiển thị chân dung nhân vật (chưa có code) | — | DONE |
| T511 | P1 | Luật mới + chế độ 2 xúc xắc + bàn 56 ô (`docs/design/RULES.md`) | — | DONE |
| T512 | P1 | Bốn vật phẩm mới (Dây Thừng, Móng Sắt, Chuông Ngủ, Túi Thần Tài) | — | DONE |
| T514 | P1 | Ghép bàn đồng quê: nạp model ô, sân chuồng, tâm bàn, vật góc; ghép atlas biểu cảm | Asset của Codex | DONE |
| T515 | P1 | Không dùng emoji của máy trong giao diện | — | DONE |
| T513 | P2 | Biểu cảm nhân vật tự hiện theo trận; đặt asset request cho Codex | — | DONE |
| T509 | P1 | Chọn áo khoác ngựa (offline, online), vòng màu ghế dưới chân | A01 | DONE |
| T516 | P2 | Ghép `ui.item_icon_atlas_b` (icon 8 Bùa + 10 vật phẩm) và `ui.status_icon_atlas` (huy hiệu Chậm/Câm lặng/Miễn khống chế trên quân, icon thanh năng lượng) khi Codex giao READY | A13, A14 | DONE |
| T517 | P1 | Hệ vật phẩm công bằng Phase 1–5: 8 ô cố định, draft 1/3, túi 3 ô, tiến độ, catch-up, Pity, anti-snowball (engine + UI chọn tối thiểu) | — | DONE |
| T518 | P2 | Hệ vật phẩm Phase 6–10: UI/VFX hộp & độ hiếm, AI, mô phỏng 10.000 trận, cân bằng | T517 | IN_PROGRESS: đã chỉnh số (ENGINE_VERSION 14); còn mô phỏng ≥5.000 trận/chế độ, bot Hard, từng vật phẩm; AI dùng vật phẩm; UI |
| A15 | P1 | Codex: asset ô vật phẩm cố định và thẻ chọn (`prop.item_tile`, `ui.rarity_atlas`, `ui.draft_card_frame`, `vfx.item_pickup`, `vfx.item_respawn`, `vfx.item_contact_shadow`); prompt `docs/assets/CODEX_PROMPT_ITEM_TILES.md` | T517 | DONE |
| A16 | P1 | Codex: asset HUD trong trận theo ảnh mẫu `docs/design/ui/match_hud_reference.png` (`ui.hud_atlas`, `ui.hud_glow_atlas`, `ui.hud_icon_atlas`); prompt `docs/assets/CODEX_PROMPT_MATCH_HUD.md` | — | DONE (Codex giao; mới ghép `ui.hud_atlas`) |
| T521 | P1 | Bộ kỹ năng nhân vật V4 (engine, bot, UI chọn mục tiêu, quy tắc khiên mới) | — | DONE; còn mô phỏng cân bằng |
| A24 | P2 | Codex: hiệu ứng kỹ năng V4; prompt `docs/assets/CODEX_PROMPT_SKILL_VFX_V4.md` | T521 | DONE |
| T519 | P1 | Dựng lại bố cục màn trong trận theo ảnh mẫu bằng asset A16 (thẻ người chơi, khung phải, bảng Kỹ năng & Vật phẩm, thanh biểu cảm); chốt trước với Owner: Lv., Nhiệm vụ, đồng hồ ván | A16 | TODO |
| T510 | P1 | So 10 áo ở 64 px, hai hướng, bốn ghế; đối chiếu HEX; đo draw call trên điện thoại | A07, A08 | TODO |

## Project Owner
| ID | Việc | Mở khóa |
|---|---|---|
| O1 | Duyệt nhân vật và kỹ năng (`docs/design/M3_CHARACTERS.md`) | A02–A04, T302 |
| O2 | Duyệt vật phẩm (`docs/design/M4_ITEMS.md`) | A05, A06, T402 |
| D4, D5 | Thời lượng trận; nơi triển khai (`ROADMAP.md`) | T601, T508 |

## M5 — Production online (Claude Code)
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T504 | P1 | PostgreSQL (Supabase) sau lớp `Store`; đã thử trên Supabase thật: tạo bảng, ghi, restart đọc lại, RLS chặn khóa anon | — | DONE |
| T505 | P1 | Khôi phục trận sau restart: lưu seed + hành động của trận đang chơi, dựng lại bằng phát lại. Test với pg-mem; chưa thử trên Supabase thật | T504 | DONE |
| T506 | P1 | Rate limit | — | DONE |
| T507 | P2 | Log và metrics | — | TODO |
| T508 | P2 | Docker, triển khai, sao lưu | T504, D5 | BLOCKED |

## M6 — Hoàn thiện (Claude Code)
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T601 | P2 | Chế độ 2 quân mỗi người | D4 | BLOCKED |
| T602 | P2 | Tối ưu di động, tách bundle JS | — | TODO |
| T603 | P2 | Hướng dẫn người mới | — | TODO |
| T604 | P2 | Accessibility | — | TODO |
| T605 | P3 | Cập nhật `README.md` (còn mô tả V1) | — | TODO |
| T606 | P1 | Đấu đội 2v2, giai đoạn cuối, ô an toàn, giao diện Nông trại, màn tải hai chặng | — | DONE |
| T607 | P1 | Tủ đồ ngựa ghép lớp và biểu cảm theo màu lông | — | DONE |
| T608 | P1 | Bạn bè: tìm theo ID/tên, lời mời, nhắn tin (100 tin/cặp), thống kê, mời vào phòng, link phòng | T504 | DONE |
| T610 | P1 | Cổng chuồng: luật `homeGate`, bot, đồng bộ, model `prop.home_gate` có animation, hiệu ứng, âm thanh, thông báo; tường thành 3D cho ô bị chắn | — | DONE |
| T611 | P1 | Bản đồ Thảo Nguyên Huyền Thoại: hệ bản đồ (`packs/arena.*.json`) chọn khi tạo trận, nền 3 lớp parallax, ánh sáng, đốm sáng, lửa đuốc, chế độ nhẹ. Còn lại: xem trên điện thoại thật, bàn 56 ô, cổng đá riêng (tùy chọn) | — | DONE |
| T612 | P2 | Bản đồ Phố Việt (`pho-viet`): bàn, ô, cảnh ba lớp, hoa giấy quanh tường, cổng chuồng và xúc xắc riêng. `prop.corner_decor_pho_viet` chưa dùng (khung bàn đã có đèn lồng góc) | T611 | DONE |
| T613 | P2 | Vẽ lại `background.pho_viet_far` để Tháp Rùa, hồ và cầu Long Biên không bị bàn che (tọa độ trong ASSET_REQUESTS.json), rồi ghép và chụp lại. Ảnh chọn bản đồ tự cập nhật theo | Codex | DONE |
| T614 | P2 | 8 biểu tượng trạng thái còn thiếu trong `ui.status_icon_atlas` (v3). Sau khi giao: xóa `three/statusPaths.ts`, chụp lại trong trận | Codex | DONE |
| T615 | P2 | Thảo Nguyên đổi sang đêm trăng: ba lớp nền và hoa lá quanh tường v2. Sau khi giao: chỉnh `hemisphere`/`sun`/`motes` (đom đóm), thêm `liftPortrait: 0`, chụp lại | Codex | DONE |
| T616 | P2 | Đuốc Thảo Nguyên đêm trăng: `board.grassland` v2 (bốn ngọn lửa tách node `flame_1..4`, pivot ở chân lửa). Yêu cầu chi tiết trong ASSET_REQUESTS.json | Codex | DONE |
| T617 | P2 | Hiệu ứng đuốc Three.js, chỉ cho Thảo Nguyên (khai trong `arena` json): lửa bập bùng lệch pha, quầng additive, ánh sáng cục bộ, tàn lửa theo gió; mức High/Medium/Low, tôn trọng reduced-motion, không cấp phát mỗi frame, dọn khi đổi bản đồ. Kiểm bàn 48 và 56 ô, desktop, mobile, xoay camera; chụp ảnh và quay video. Phụ thuộc T616. Mức: Cao = đầy đủ, Tự động máy khỏe = vừa, Thấp/máy yếu = nhẹ. Chưa đo FPS trên điện thoại thật | T616 | DONE |
| T618 | P2 | Năm tiếng ngựa hí trong `audio.sfx_board` v4 (`neigh_spawn/home/capture/level_up/skill`). Yêu cầu trong ASSET_REQUESTS.json | Codex | DONE |
| T619 | P2 | Phát tiếng hí khi ra quân, lên chuồng, đá đối thủ, lên cấp, dùng kỹ năng nhân vật; chồng lên âm sẵn có, theo cài đặt âm lượng hiệu ứng, không chồng nhiều tiếng hí cùng lúc. Phụ thuộc T618 | T618 | DONE |
| T620 | P2 | Tăng phần nhận của vật phẩm năng lượng để lời ròng sau phí không còn 0 hay âm. Chưa mô phỏng lại cân bằng | — | DONE |
| T621 | P2 | Màn chào và màn chính theo ảnh mẫu `docs/assets/reference/home_farm.png`: bố cục chung, ba nút vàng/xanh/tím, hàng ô chức năng, thanh trên | — | DONE; chờ Codex vẽ `ui.welcome_farm` v3 (bảng cờ đỏ, icon `tile_*`) |
| T622 | P2 | Nhặt vật phẩm không giới hạn theo lượt (bỏ `maxPickupsPerTurn`); đá người dẫn đầu được thưởng thêm `leaderCapture` 15. Chưa mô phỏng lại cân bằng | — | DONE |
| T623 | P1 | Codex vẽ `background.pho_viet_far` v3: đưa đường tiếp giáp hồ và sân gạch lên y=430 (ngang mép trên bàn), thêm hàng rào ven hồ; giữ nguyên tháp Rùa, cầu Long Biên, bàn và camera. Claude Code ghép khi READY, chụp desktop, mobile ngang và dọc, kiểm tra bàn 48 và 56 ô | Codex | DONE: v3 đã ghép, chụp desktop, mobile ngang và dọc, bàn 48 và 56 ô |
| T624 | P1 | Codex thay nhạc nền bằng "Hyperfun" (Kevin MacLeod, CC BY 4.0): `audio.music` v5, menu và match là hai đoạn loop khác nhau, victory giữ nguyên v4. Claude Code ghép khi READY: ghi công ở Cài đặt (Giới thiệu hoặc Bản quyền), chuyển nhạc sảnh và trận mượt, không phát chồng, theo âm lượng và công tắc nhạc, kiểm tra loop desktop và mobile | Codex | DONE: v5 đã ghép; ghi công trong Cài đặt; đã kiểm tra điểm lặp và chuyển bài |
| T625 | P1 | Hút năng lượng theo % năng lượng hiện có (`drainPercent`, `percent`); trần cơ bản 150, mỗi cấp +50, hồi 5 mỗi lượt, thưởng đá 20/35/50, về đích 25. Cần mô phỏng cân bằng lại, nhất là chi phí kỹ năng và vật phẩm so với trần mới | — | DONE; chờ mô phỏng |
| T626 | P1 | Cửa hàng vật phẩm trong trận: mua bằng năng lượng, giá theo độ hiếm, 1 món/lượt, nút cạnh Thống kê (phím B); `buy_item` + `canBuy` trong engine, `ShopPanel` ở web. Cần mô phỏng cân bằng (giá so với trần năng lượng) và dạy bot mua | — | DONE; chờ cân bằng |
| T632 | P1 | Băng Vực đóng băng đối thủ gần nhất; Cấm Địa 3 vòng; sửa nút kỹ năng trên điện thoại | T631 | DONE; chờ duyệt |
| T633 | P1 | Sửa chat: sticker/câu nhanh có dòng trong khung chat, đóng bảng chọn, báo lỗi giới hạn tốc độ | T632 | DONE; chờ duyệt |
| T634 | P1 | 2v2 Phase 0–1: audit, danh tính đội (`teams.json`, `identity.ts`), màu quân cá nhân (`room:color`, bộ chọn màu, cảnh báo), 14 yêu cầu asset Codex | T633 | DONE; chờ duyệt (Phase 2–7 chưa làm) |
| T635 | P1 | 2v2 Phase 2: 8/8, bỏ lượt người 4/4, không chồng quân đồng đội, mô phỏng | T634 | DONE; chờ duyệt |
| T636 | P1 | 2v2 Phase 3: Target Resolver, kiểm tra mục tiêu, fuzz không hại đồng đội, AI đội | T635 | DONE; chờ duyệt (AI đội chưa chứng minh lợi thế) |
| T637 | P1 | 2v2 Phase 4: thẻ hình thức, phòng chờ hai đội, đổi đội/vị trí, xáo đội, điền máy, kiểm tra đội hợp lệ | T636 | DONE; chờ duyệt |
| T638 | P1 | 2v2 Phase 5: bảng điểm, thẻ người chơi theo đội, lớp nhận diện quân, chỉ báo mục tiêu, ping, lời bình, nền kết quả; Tứ Linh làm danh tính đội; tên đội, đội trưởng, bắt buộc Sẵn sàng | T637 | DONE; chờ duyệt (còn: hình riêng Bạch Hổ/Huyền Vũ từ Codex, ping chỉ vào quân) |
| T639 | P1 | 2v2 Phase 6: mô phỏng cân bằng (7 cấu hình), hồi quy 1v1/FFA, nối lại và máy giữ chỗ, tương thích bản đồ | T638 | DONE; chờ duyệt (đề xuất chỉnh Băng/Mộc chờ quyết định) |
| T640 | P1 | 2v2 Phase 7: màn kết quả đội, hợp đồng asset v0.2, tài liệu triển khai và danh sách tồn tại | T639 | DONE; chờ duyệt |
| T631 | P1 | Luật: đá quân đặt lại chuỗi thêm lượt, ưu tiên trước giới hạn 3 lần | — | DONE; chờ duyệt |
| T630 | P2 | Ghép bản đồ Xuân Phú Quý; nhạc riêng từng bản đồ (`music` trong arena, yêu cầu 3 gói `audio.music_*` cho Codex) | T627 | DONE |
| T627 | P2 | Bot dùng vật phẩm cơ chế mới + đo sức mạnh vật phẩm (`item-power.ts`, ITEM_POWER_V28.md); đã áp dụng chi phí riêng từng món (`energyCost` trong items.json) và giá cửa hàng riêng (`shopPrice`); cửa hàng có hồi chờ 2 vòng và giá +20% mỗi món đã mua | — | DONE; chờ mô phỏng lại |
| T628 | P2 | Balance V29 vật phẩm: `tags`, `ai.priority`/`ai.when`, `energyCost`, `usesPerMatch`, `reverse.max`; sửa lượt thưởng khi bỏ lượt, Hộp Song Sinh tự nhân bản, bot dùng trùng; item-power có nhân vật và chi phí thật (`cost`). Còn: nhóm +9–11 (Sóng Thần, Cổng Dịch Chuyển, Hàng Rào Gai, Túi Thần Tài, La Bàn), 10 món bot chưa dùng | — | DONE; còn cân bằng tiếp |
| T629 | P2 | Xem trước tuyệt chiêu từng nhân vật trong bảng Nhân vật: minh họa trên đường chạy (số liệu cấp gốc từ skills.json) và phát lại cảnh cut-in; dùng asset sẵn có, không cần asset mới | — | DONE |
| T609 | P1 | Tốc chiến luật mới, 12 giây mỗi quyết định, khiên cho đi chung ô, bẫy chặn đường, chọn kho JSON/database, script xóa database | — | DONE |
