# prop.home_gate v1 — cổng chuồng

Tái tạo: `node assets/source/A29/home_gate.mjs` (Three.js, không cần Blender; không có file `.blend`). Ảnh trong game: chạy `pnpm --filter @ccn/web dev` rồi `node assets/source/A29/ingame.cjs`.

Quy ước (bản thay thế phải giữ đúng): gốc giữa chân cổng; **+X quay về ô trước cổng**, cổng rộng theo trục Z (≤ 1.2), cao ≤ 0.75, mở về -X.

- Node: `Gate_Root` > `Gate_Frame`, `Gate_Pillar_L/R`, `Gate_Door_L/R` (gốc node tại bản lề), `Gate_Lock`, `Gate_Emblem`, `Gate_Energy` (> `Gate_Energy_L/R`).
- Material: `MAT_Stone`, `MAT_Gold`, `MAT_Door`, `MAT_TeamColor`, `MAT_Energy`, `MAT_Lock`. Game đổi màu `MAT_TeamColor` và `MAT_Energy` theo ghế.
- Clip: `Gate_Closed_Idle`, `Gate_Open` (1.2 s), `Gate_Open_Idle`, `Gate_Close`.
