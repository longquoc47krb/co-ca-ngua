# Triển khai: web trên Vercel, server trên Render, dữ liệu trên Supabase

```
Trình duyệt ──► Vercel (apps/web, tĩnh)
     │              └─ /api/*  ── rewrite ──►  Render (apps/server)
     └──── Socket.IO (nối thẳng, VITE_SOCKET_URL) ──►  Render ──► Supabase (Postgres)
```

`/api` đi qua rewrite của Vercel nên cookie đăng nhập là cookie cùng tên miền (không cần SameSite=None, không bị Safari chặn). Socket.IO không đi qua rewrite được nên nối thẳng Render, xác thực bằng access token, không cần cookie.

## 1. Render (làm trước)
1. New → Blueprint → chọn repo này. Render đọc `render.yaml` (Docker, `deploy/server.Dockerfile`, health check `/api/health`, vùng Singapore, gói `starter`).
2. Khi được hỏi, nhập `DATABASE_URL` (chuỗi Session pooler của Supabase, mật khẩu mã hóa phần trăm). `CCN_SECRET` Render tự sinh và giữ cố định; đổi nó thì mọi người bị đăng xuất. `CCN_CORS_ORIGIN` đã điền sẵn tên miền Vercel.
   Thiếu `DATABASE_URL` trên Render thì server không khởi động và ghi `LỖI CẤU HÌNH` trong log (tránh lặng lẽ lưu vào file rồi mất dữ liệu khi deploy lại). Cố ý lưu file thì đặt `CCN_STORE=json`.
3. Không dùng gói free: nó ngủ sau 15 phút không có yêu cầu, làm rớt kết nối Socket.IO và mất phòng đang nằm trong RAM.
4. Sau khi deploy, ghi lại địa chỉ dạng `https://ccn-server.onrender.com`; mở `<địa chỉ>/api/health` phải thấy `{"ok":true,...}`.

## 2. Vercel
1. Thêm rewrite vào `vercel.json`, đặt trước rewrite về `index.html`:
   `{ "source": "/api/:path*", "destination": "https://<địa-chỉ-render>/api/:path*" }`
2. Environment Variables: `VITE_SOCKET_URL` = `https://<địa-chỉ-render>`.
3. Deploy: nối repo GitHub (Root Directory là thư mục gốc) hoặc `npx vercel --prod`.
4. Cập nhật `CCN_CORS_ORIGIN` trên Render cho khớp tên miền Vercel cuối cùng.

## Tài liệu API
Swagger UI ở `https://<địa-chỉ-render>/docs` (spec JSON: `/docs/json`). Đặt `CCN_DOCS=0` để tắt. Địa chỉ Vercel không có `/docs` vì chỉ `/api` được chuyển sang Render.

## Giới hạn hiện tại
- Chỉ chạy **một** bản server. Phòng và trận đang chơi nằm trong RAM; restart là mất trận đang chơi (T505 sẽ khôi phục).
- Mọi lần deploy mới hoặc restart đều ngắt trận đang chơi cho tới khi có T505.
