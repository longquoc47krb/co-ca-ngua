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
| T302 | P0 | Content nhân vật/kỹ năng (bản đề xuất, chờ Owner duyệt: `docs/design/M3_CHARACTERS.md`) | T301, D1, D3 | DOING |
| T303 | P1 | UI chọn nhân vật, dùng kỹ năng, chọn mục tiêu | T301 | DONE |
| T304 | P1 | Bot dùng kỹ năng + mô phỏng cân bằng | T302 | DONE |

## M4 — Vật phẩm
| ID | P | Task | Phụ thuộc | Status |
|---|---|---|---|---|
| T401 | P0 | Túi đồ, board object, lọc view + event theo ghế | T301 | DONE |
| T402 | P0 | Content vật phẩm (bản đề xuất, chờ Owner duyệt: `docs/design/M4_ITEMS.md`) | T401, D3 | DOING |

M5 và M6 sẽ chia task khi M4 gần xong.
