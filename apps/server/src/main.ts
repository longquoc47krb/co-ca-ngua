import { config } from './config.js';
import { startServer } from './index.js';

const s = await startServer();
console.log(`Cờ Cá Ngựa server chạy tại http://localhost:${s.port}`);
console.log(`Lưu trữ: ${!config.persist ? 'chỉ bộ nhớ' : config.databaseUrl ? 'DATABASE THẬT (Postgres)' : 'file JSON (dev)'}`);
const stop = () => s.close().finally(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
