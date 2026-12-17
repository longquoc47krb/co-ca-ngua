import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const target = process.env.CCN_SERVER ?? 'http://127.0.0.1:3001';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': { target, changeOrigin: true },
      '/socket.io': { target, ws: true, changeOrigin: true },
    },
  },
  build: { chunkSizeWarningLimit: 900 },
});
