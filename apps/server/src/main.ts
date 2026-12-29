import { config, storageProblem } from './config.js';
import { startServer } from './index.js';

const problem = storageProblem(process.env, process.argv, !!config.databaseUrl);
if (problem) {
  console.error(`LỖI CẤU HÌNH: ${problem}`);
  process.exit(1);
}

const s = await startServer();
console.log(`Cờ Cá Ngựa server chạy tại http://localhost:${s.port}`);
console.log(`Lưu trữ: ${!config.persist ? 'chỉ bộ nhớ' : config.databaseUrl ? 'DATABASE THẬT (Postgres)' : 'file JSON (dev)'}`);
const stop = () => s.close().finally(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
