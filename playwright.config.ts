import { defineConfig } from '@playwright/test';

// Chạy trên bản build, KHÔNG bật server game: PvE và hot-seat phải chơi được hoàn toàn trên trình duyệt.
export default defineConfig({
  testDir: 'e2e',
  timeout: 8 * 60_000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 640, height: 560 }, // khung nhỏ: WebGL phần mềm chạy nhanh hơn
    // máy dev dùng Edge có sẵn; CI dùng Chromium của Playwright
    channel: process.env.CI ? undefined : 'msedge',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
    screenshot: 'only-on-failure',
    // tour người mới đã xem, để nó không che nút trong các bài test khác (tour.spec tự bỏ cờ này)
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'ccn.tour', value: '["match","home","welcome"]' }] }] },
  },
  webServer: {
    command: 'pnpm --filter @ccn/web preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
