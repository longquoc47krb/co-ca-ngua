import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SEATS = ['Đỏ', 'Xanh dương', 'Vàng', 'Xanh lá'];
const CHOICE: Record<string, string> = { human: 'Người chơi', easy: 'Máy Dễ', medium: 'Máy Vừa', hard: 'Máy Khó', none: 'Để trống' };
const rollButton = (page: Page) => page.getByRole('button', { name: /Tung xúc xắc/ });
const result = (page: Page) => page.getByRole('button', { name: 'Đấu lại' });

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

async function setup(page: Page, choices: string[], url = '/?speed=40') {
  await page.goto(url);
  await page.getByRole('button', { name: /Chơi với máy/ }).click();
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: `Ghế ${SEATS[i]}`, exact: true }).click();
    await page.getByRole('radio', { name: CHOICE[choices[i]], exact: true }).click();
    await page.getByRole('button', { name: 'Xong' }).click();
  }
  await page.getByRole('radio', { name: 'Tốc chiến' }).click();
}

/** Một thao tác của người chơi nếu đang tới lượt: tung, hoặc chọn quân đầu tiên đi được (phím 1 hai lần). */
async function act(page: Page): Promise<'roll' | 'move' | 'wait'> {
  const card = page.locator('.draft-card').first();
  if (await card.isVisible()) {
    await card.click({ timeout: 1000 }).catch(() => {});
    const skipDraft = page.getByRole('button', { name: 'Bỏ qua' });
    if (await skipDraft.isVisible()) await skipDraft.click({ timeout: 1000 }).catch(() => {});
    return 'move';
  }
  // Song Mệnh: phải chọn một trong hai kết quả rồi trận mới đi tiếp
  const fate = page.getByRole('group', { name: /chọn một kết quả/ }).getByRole('button').first();
  if (await fate.isVisible()) {
    await fate.click({ timeout: 1000 }).catch(() => {});
    return 'move';
  }
  const skip = page.getByRole('button', { name: /bỏ lượt/ });
  if (await skip.isVisible()) {
    await skip.click({ timeout: 1000 }).catch(() => {});
    return 'move';
  }
  // dùng kỹ năng mỗi khi có (kỹ năng cần mục tiêu thì chọn mục tiêu đầu tiên)
  const skill = page.locator('.btn.skill:not(.on)');
  if (await skill.isVisible()) await page.keyboard.press('k');
  if (await page.locator('.btn.skill.on').isVisible()) {
    // kỹ năng chọn cách (±1 của Phong, ô bẫy của Mộc...) hiện nhóm nút lựa chọn thay vì quân
    const choice = page.getByRole('group', { name: 'Lựa chọn' }).getByRole('button').first();
    if (await choice.isVisible()) {
      await choice.click({ timeout: 1000 }).catch(() => {});
      return 'move';
    }
    await page.keyboard.press('1');
    return 'move';
  }
  if (await rollButton(page).isVisible()) {
    // nút nhấp nháy liên tục nên không bao giờ "đứng yên": bỏ qua kiểm tra đó
    await rollButton(page).click({ force: true, timeout: 2000 }).catch(() => {});
    return 'roll';
  }
  if (await page.getByText(/Chạm quân đang nhấp nhô/).isVisible()) {
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    return 'move';
  }
  return 'wait';
}

async function playUntil(page: Page, done: () => Promise<boolean>) {
  while (!(await done())) {
    await act(page);
    await page.waitForTimeout(50);
  }
}

test('PvE: chơi trọn một trận với máy, không có server', async ({ page }) => {
  const errors = collectErrors(page);
  const workers: string[] = [];
  page.on('worker', (w) => workers.push(w.url()));

  await setup(page, ['human', 'hard', 'medium', 'easy']);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  // lần tải đầu phải nạp hình của mọi bản đồ: máy chậm mất hơn 5 giây mặc định
  await expect(page.locator('.board-canvas')).toBeVisible({ timeout: 60_000 });
  await playUntil(page, () => result(page).isVisible());

  await expect(page.locator('.ranking li')).toHaveCount(4);
  expect(workers.some((u) => u.includes('bot.worker'))).toBe(true);
  expect(errors).toEqual([]);

  // đấu lại bắt đầu trận mới
  await result(page).click();
  await expect(result(page)).toBeHidden();
  await expect(page.locator('.board-canvas')).toBeVisible();
});

test('hot-seat: hai người chuyền lượt, tạm dừng và thoát', async ({ page }) => {
  const errors = collectErrors(page);
  await setup(page, ['human', 'none', 'human', 'none']);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();

  const turns = new Set<string>();
  await playUntil(page, async () => {
    if (await rollButton(page).isVisible()) turns.add((await rollButton(page).innerText()).trim().split(':')[0]);
    return turns.size === 2;
  });

  // mở menu thì trận đứng yên
  await page.getByTitle('Menu').click();
  const log = page.locator('.feed');
  const before = await log.innerText();
  await page.waitForTimeout(1500);
  expect(await log.innerText()).toBe(before);
  await page.getByRole('button', { name: 'Thoát, chơi tiếp sau' }).click();
  await expect(page.getByRole('button', { name: /Chơi với máy/ })).toBeVisible();

  // trận mới sau khi rời giữa chừng vẫn chạy hoạt ảnh bình thường
  await setup(page, ['human', 'none', 'medium', 'none'], '/?speed=40');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  let actions = 0;
  await playUntil(page, async () => (await page.locator('.feed-log').count()) >= 4 && ++actions > 0);
  expect(errors).toEqual([]);
});

test('cảnh tuyệt chiêu: chọn chế độ ở menu, được nhớ sau khi tải lại, và không chặn trận', async ({ page }) => {
  const errors = collectErrors(page);
  await setup(page, ['human', 'none', 'medium', 'none']);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.getByTitle('Menu').click();
  const group = page.getByRole('radiogroup', { name: 'Chế độ cảnh tuyệt chiêu' });
  await expect(group.getByRole('radio', { name: 'Đầy đủ' })).toHaveAttribute('aria-checked', 'true');
  await group.getByRole('radio', { name: 'Rút gọn' }).click();
  await expect(group.getByRole('radio', { name: 'Rút gọn' })).toHaveAttribute('aria-checked', 'true');
  await page.getByLabel('Âm thanh tuyệt chiêu').uncheck();
  await page.reload();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ccn.cinematic.v1') ?? '{}'));
  expect(saved).toMatchObject({ mode: 'quick', skillSfx: false });
  // chơi tiếp với chế độ rút gọn: không có lớp phủ nào kẹt lại
  await setup(page, ['human', 'none', 'medium', 'none']);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await playUntil(page, async () => (await page.locator('.feed-log').count()) >= 4);
  await expect(page.locator('.cin')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('PWA: mở một lần, tắt web server, tải lại vẫn chơi được', async ({ browser }) => {
  const web = join(__dirname, '..', 'apps', 'web');
  const url = 'http://localhost:4174';
  const server = spawn(process.execPath, [join(web, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', '4174', '--strictPort'], { cwd: web, stdio: 'ignore' });
  const context = await browser.newContext({ baseURL: url });
  // cổng này không nằm trong storageState của config: tự đánh dấu đã xem tour, kẻo thẻ tour che nút tung
  await context.addInitScript(() => localStorage.setItem('ccn.tour', '["match","home","welcome"]'));
  try {
    await expect.poll(() => fetch(url).then((r) => r.ok, () => false), { timeout: 30_000 }).toBe(true);
    const page = await context.newPage();
    const errors = collectErrors(page);
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);

    await new Promise<void>((res) => { server.once('exit', () => res()); server.kill(); });
    await expect.poll(() => fetch(url).then(() => true, () => false)).toBe(false);

    await setup(page, ['human', 'hard', 'none', 'none'], '/?speed=20');
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(page.locator('.board-canvas')).toBeVisible();
    // asset của Codex lấy từ cache: icon atlas được dùng thay emoji
    await expect(page.locator('.tools .atlas-mask').first()).toBeVisible();
    await playUntil(page, async () => (await page.locator('.feed-log').count()) >= 4);
    expect(errors).toEqual([]);
  } finally {
    server.kill();
    await context.close();
  }
});
