import { expect, test } from '@playwright/test';

test('chế độ thử nghiệm: mở khóa bằng lệnh console, mở bảng bằng F2, thêm vật phẩm và nạp năng lượng', async ({ page }) => {
  await page.goto('/?speed=40');
  await page.getByRole('button', { name: /Chơi offline/ }).click();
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
  await page.getByRole('button', { name: /Chơi offline/ }).click();
  await page.getByRole('button', { name: 'Bắt đầu trận' }).click();
  await expect(page.getByRole('button', { name: /Tung xúc xắc|Menu/ }).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Chế độ thử nghiệm \(F2\)/ })).toHaveCount(0);
});
