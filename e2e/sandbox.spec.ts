import { expect, test } from '@playwright/test';

test('chế độ thử nghiệm: mở khóa bằng lệnh console, mở bảng bằng F2, thêm vật phẩm và nạp năng lượng', async ({ page }) => {
  await page.goto('/?speed=40');
  await page.getByRole('button', { name: /Chơi với máy/ }).click();
  await expect(page.getByText('Chế độ thử nghiệm')).toHaveCount(0); // không có nút trên giao diện
  await page.evaluate(() => (window as unknown as { ccn: { sandbox: () => string } }).ccn.sandbox());
  await page.getByRole('button', { name: 'Bắt đầu trận' }).click();
  const open = page.getByRole('button', { name: /Chế độ thử nghiệm \(F2\)/ });
  await expect(open).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press('F2');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Đầy', exact: true }).click();
  await dialog.getByRole('button', { name: 'Thêm vào túi' }).click();
  await expect(dialog.getByText(/Túi vật phẩm \(1\/6\)/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Đóng', exact: true }).last().click();
  await expect(page.getByRole('group', { name: 'Túi vật phẩm' }).locator('.bag-cell')).toHaveCount(1);
});

test('chưa mở khóa bằng console thì không có nút F2', async ({ page }) => {
  await page.goto('/?speed=40');
  await page.getByRole('button', { name: /Chơi với máy/ }).click();
  await page.getByRole('button', { name: 'Bắt đầu trận' }).click();
  await expect(page.getByRole('button', { name: /Tung xúc xắc|Menu/ }).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Chế độ thử nghiệm \(F2\)/ })).toHaveCount(0);
});

test.describe('điện thoại', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test('chạm 7 lần vào tiêu đề để bật chế độ thử nghiệm, mở bảng bằng nút', async ({ page }) => {
    await page.goto('/?speed=40');
    await page.getByRole('button', { name: /Chơi với máy/ }).tap();
    const title = page.getByRole('heading', { name: 'Chơi với máy' });
    for (let i = 0; i < 7; i++) await title.tap();
    await expect(page.getByText('Đã bật chế độ thử nghiệm', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'Bắt đầu trận' }).tap();
    const open = page.getByRole('button', { name: /Chế độ thử nghiệm \(F2\)/ });
    await expect(open).toBeVisible({ timeout: 30_000 });
    await open.tap();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Đầy', exact: true }).tap();
    await dialog.getByRole('button', { name: 'Thêm vào túi' }).tap();
    await expect(dialog.getByText(/Túi vật phẩm \(1\/6\)/)).toBeVisible();
    await page.screenshot({ path: 'test-results/sandbox-phone.png' });
  });
});
