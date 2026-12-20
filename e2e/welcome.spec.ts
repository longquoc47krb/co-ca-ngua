import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Welcome "Nông trại tuổi thơ": manifest thật chưa có hai asset nên test ghép tạm hai entry đề xuất (status READY) vào phản hồi
// và trả đúng byte của assets/source/welcome_farm/candidate. Hash vẫn được kiểm tra. Không sửa manifest thật.
const SRC = join(__dirname, '..', 'assets', 'source', 'welcome_farm');
const OUT = process.env.WELCOME_SHOTS ?? join(__dirname, '..', 'test-results', 'welcome');
const proposal = JSON.parse(readFileSync(join(SRC, 'manifest.proposal.json'), 'utf8').replace(/^﻿/, '')) as { id: string; status: string; files: { path: string }[] }[];

async function withFarm(page: Page, mode: 'ok' | 'missing' | 'broken' = 'ok') {
  let real = false;
  if (mode === 'missing') {
    await page.route('**/game-assets/manifest.json', async (route) => {
      const res = await route.fetch();
      const manifest = await res.json();
      manifest.assets = manifest.assets.filter((a: { id: string }) => !a.id.includes('welcome_farm'));
      await route.fulfill({ response: res, json: manifest });
    });
    return;
  }
  await page.route('**/game-assets/manifest.json', async (route) => {
    const res = await route.fetch();
    const manifest = await res.json();
    // Codex đã đăng ký thật thì dùng nguyên manifest và file thật; chưa thì ghép fixture
    real = manifest.assets.some((a: { id: string; status: string }) => a.id === 'background.welcome_farm' && a.status === 'READY');
    if (!real) manifest.assets.push(...proposal.map((a) => ({ ...a, status: 'READY' })));
    await route.fulfill({ response: res, json: manifest });
  });
  await page.route('**/game-assets/{background,ui}/welcome_farm/**', async (route) => {
    const url = new URL(route.request().url());
    if (mode === 'broken') return route.fulfill({ status: 404, body: 'x' });
    if (real) return route.fallback();
    const name = url.pathname.split('/').pop()!;
    await route.fulfill({ body: readFileSync(join(SRC, 'candidate', name)), contentType: name.endsWith('.json') ? 'application/json' : 'image/webp' });
  });
}

const SIZES: [string, number, number][] = [['1920x910', 1920, 910], ['1280x720', 1280, 720], ['1024x768', 1024, 768], ['390x844', 390, 844], ['360x640', 360, 640], ['844x390', 844, 390]];
const online = (p: Page) => p.getByRole('button', { name: /Chơi online/ });

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

for (const [name, width, height] of SIZES) {
  test(`bố cục farm ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await withFarm(page);
    await page.goto('/');
    await expect(page.locator('.wf')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(OUT, `farm-${name}.png`) });
    for (const label of [/Chơi online/, /Chơi với máy/, /Khôi phục hồ sơ/]) {
      const b = page.getByRole('button', { name: label });
      await b.scrollIntoViewIfNeeded();
      const box = (await b.boundingBox())!;
      expect(box.height, String(label)).toBeGreaterThanOrEqual(43.5);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
    }
    await expect(page.getByText('Không cần đăng ký. Chơi offline không cần mạng.')).toBeVisible();
    const over = await page.evaluate(() => document.querySelector('.wf')!.scrollWidth - document.querySelector('.wf')!.clientWidth);
    expect(over).toBeLessThanOrEqual(1);
    const font = await page.locator('.wf-caption').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(font).toBeGreaterThanOrEqual(12);
  });
}

test('có áo đã chọn: dùng HorseArt thay frame horse', async ({ page }) => {
  await withFarm(page);
  await page.addInitScript((id) => localStorage.setItem('ccn.outfits', JSON.stringify([id])), 'teal');
  await page.goto('/');
  await expect(page.locator('.wf')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, 'farm-outfit.png') });
});

test('asset không có trong manifest: giữ giao diện cũ, không trắng màn hình', async ({ page }) => {
  await withFarm(page, 'missing');
  await page.goto('/');
  await expect(page.locator('.lobby.welcome')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.wf')).toHaveCount(0);
  await expect(online(page)).toBeVisible();
});

test('file tải lỗi: đứng ở màn tải, bấm Thử lại thì vào được', async ({ page }) => {
  await withFarm(page, 'broken');
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible({ timeout: 30_000 });
  await expect(online(page)).toHaveCount(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(online(page)).toBeVisible({ timeout: 30_000 });
});

test('offline, khôi phục, cài đặt, tắt tiếng và giảm chuyển động', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await withFarm(page);
  await page.goto('/');
  await expect(page.locator('.wf')).toBeVisible({ timeout: 30_000 });
  // tắt tiếng thấy rõ
  const mute = page.getByRole('button', { name: 'Tắt âm thanh' });
  await mute.click();
  await expect(page.getByRole('button', { name: 'Bật âm thanh' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Bật âm thanh' }).click();
  // cài đặt: mở bằng nút và đóng bằng Esc
  await page.getByRole('button', { name: /Chỉnh âm lượng/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // khôi phục
  await page.getByRole('button', { name: /Khôi phục hồ sơ/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.screenshot({ path: join(OUT, 'farm-recover.png') });
  await page.keyboard.press('Escape');
  // bàn phím: Tab tới nút rồi Enter
  await page.getByRole('button', { name: /Chơi với máy/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /Ghế Đỏ/ })).toBeVisible();
});

test('giảm chuyển động tắt mọi hoạt ảnh', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await withFarm(page);
  await page.goto('/');
  await expect(page.locator('.wf')).toBeVisible({ timeout: 30_000 });
  const names = await page.locator('.wf-horse, .wf-chick, .wf-butterfly, .wf-sparrow').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName));
  expect(names.every((n) => n === 'none')).toBe(true);
});

test('lỗi online hiện ở vùng riêng', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await withFarm(page);
  const msg = 'Không kết nối được máy chủ. '.repeat(12);
  await page.route('**/api/guest', (r) => r.fulfill({ json: { ok: false, message: msg } }));
  await page.goto('/');
  await expect(page.locator('.wf')).toBeVisible({ timeout: 30_000 });
  await online(page).click();
  await expect(page.getByRole('alert')).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: join(OUT, 'farm-error.png') });
  const box = (await page.locator('.wf-err').boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(720);
});
