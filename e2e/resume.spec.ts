import { expect, test } from '@playwright/test';

test('chơi với máy: tải lại trang vẫn chơi tiếp đúng trận; bỏ trận thì hết nút chơi tiếp', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Chơi với máy' }).click();
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.locator('.match canvas')).toBeVisible({ timeout: 120_000 });
  await page.reload();
  const resume = page.getByRole('button', { name: /Chơi tiếp trận đang dở/ });
  await resume.click({ timeout: 60_000 });
  await expect(page.locator('.match canvas')).toBeVisible({ timeout: 120_000 });
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Bỏ trận' }).click();
  await expect(page.locator('.match')).toHaveCount(0);
  await expect(resume).toHaveCount(0);
});
