import { test, expect } from '@playwright/test';

// FR1: queue lists 8 seeded cases with order ID, channel, status; filters work.
test('queue lists all 8 seeded exception cases with order, channel and status, and filters by type and status', async ({ page }) => {
  await page.goto('/');
  const rows = page.getByTestId('case-row');
  await expect(rows).toHaveCount(8);
  await expect(page.getByRole('row', { name: /#1004/ })).toContainText('Shopify');
  await expect(page.getByRole('row', { name: /#1004/ })).toContainText('Awaiting review');
  await expect(page.getByRole('row', { name: /113-9902817-7730007/ })).toContainText('Amazon');

  await page.getByLabel('Type').selectOption('Where is my order');
  await expect(rows).toHaveCount(3);
  await page.getByLabel('Type').selectOption('all');
  await page.getByLabel('Status').selectOption('executed');
  await expect(rows).toHaveCount(0);
  await expect(page.getByText('No cases match these filters.')).toBeVisible();
});
