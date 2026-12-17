import { startServer } from './index.js';

const s = await startServer();
console.log(`Cờ Cá Ngựa server chạy tại http://localhost:${s.port}`);
const stop = () => s.close().finally(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
