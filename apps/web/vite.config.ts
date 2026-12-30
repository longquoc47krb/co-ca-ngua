import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { gameAssets, precacheList } from './vite-assets';

const target = process.env.CCN_SERVER ?? 'http://127.0.0.1:3001';

export default defineConfig({
  plugins: [react(), gameAssets(), precacheList()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: ['.onrender.com', '.vercel.app'],
    proxy: {
      '/api': { target, changeOrigin: true },
      '/socket.io': { target, ws: true, changeOrigin: true },
    },
  },
  preview: { host: true, allowedHosts: ['.onrender.com', '.vercel.app'] },
  build: { chunkSizeWarningLimit: 900 },
});
