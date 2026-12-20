import { expect, test } from '@playwright/test';

test('chơi với máy: chọn đồng đội 2v2, thẻ người chơi có nhãn đội', async ({ page }) => {
  await page.goto('/?speed=40');
  await page.getByRole('button', { name: /Chơi với máy/ }).click();
  await page.getByRole('radio', { name: /Đồng đội/ }).click();
  await page.getByRole('button', { name: 'Bắt đầu trận' }).click();
  await expect(page.locator('.pcard .team-chip')).toHaveCount(4, { timeout: 30_000 });
});
