// Xóa sạch dữ liệu game trên Postgres/Supabase. KHÔNG khôi phục được.
//   Xem trước (không xóa):  DATABASE_URL=... pnpm --filter @ccn/server db:wipe
//   Xóa thật:               DATABASE_URL=... pnpm --filter @ccn/server db:wipe --confirm=<tên máy chủ in ra ở bước xem trước>
// Chỉ đụng tới các bảng của game; cấu trúc bảng giữ nguyên.
import pg from 'pg';

const TABLES = ['friendships', 'users', 'sessions', 'history', 'live_matches'];

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error('Thiếu DATABASE_URL (chuỗi kết nối của Supabase).');
  process.exit(1);
}

// tên máy chủ kèm user: các dự án Supabase dùng chung máy chủ pooler, khác nhau ở user
const { hostname, username } = new URL(url);
const target = `${username}@${hostname}`;
const local = hostname === 'localhost' || hostname === '127.0.0.1';
const client = new pg.Client({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });
await client.connect();
try {
  const found: string[] = [];
  console.log(`Database: ${target}`);
  for (const t of TABLES) {
    const exists = (await client.query('select to_regclass($1) as t', [`public.${t}`])).rows[0].t;
    if (!exists) continue;
    found.push(t);
    console.log(`  ${t}: ${(await client.query(`select count(*) from public.${t}`)).rows[0].count} dòng`);
  }
  const confirm = process.argv.find((a) => a.startsWith('--confirm='))?.slice('--confirm='.length);
  if (!found.length) console.log('Không có bảng nào của game.');
  else if (confirm !== target) {
    console.log(`\nChưa xóa gì. Để xóa thật, thêm: --confirm=${target}`);
    if (confirm !== undefined) process.exitCode = 1;
  } else {
    await client.query(`truncate table ${found.map((t) => `public.${t}`).join(', ')}`);
    console.log('\nĐã xóa sạch. Khởi động lại server game ngay, nếu không dữ liệu còn trong bộ nhớ sẽ được ghi lại.');
  }
} finally {
  await client.end();
}
