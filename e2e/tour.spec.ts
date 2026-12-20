import { expect, test } from '@playwright/test';

// người chơi mới: không có gì lưu trên máy
test.use({ storageState: { cookies: [], origins: [] } });

test('tour chào người mới, đi hết thì không hiện lại; màn chào có nút hướng dẫn', async ({ page }) => {
  await page.goto('/');
  const card = page.getByRole('dialog', { name: /Hướng dẫn nhanh/ });
  await expect(card).toBeVisible({ timeout: 60_000 });
  await card.getByRole('button', { name: 'Tiếp' }).click();
  await card.getByRole('button', { name: 'Xong' }).click();
  await expect(card).toBeHidden();
  await page.reload();
  await page.getByRole('button', { name: 'Hướng dẫn' }).click({ timeout: 60_000 });
  await expect(card).toBeHidden();
  await page.getByRole('button', { name: 'Xem lại tour' }).click();
  await expect(card).toBeVisible();
});
