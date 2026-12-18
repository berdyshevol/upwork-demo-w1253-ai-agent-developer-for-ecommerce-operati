import { test, expect } from '@playwright/test';
import { openCase } from './helpers';

// AC (FR3, FR4, FR5): #1004 is fulfillment_delay and every summary sentence links to a source.
test('case #1004 is classified fulfillment_delay and every summary sentence cites a source record or policy clause', async ({ page }) => {
  await openCase(page, '1004');
  await expect(page.getByTestId('classification')).toHaveText('fulfillment_delay');
  await expect(page.getByTestId('confidence')).toContainText('High');

  const claims = page.getByTestId('summary-claim');
  const n = await claims.count();
  expect(n).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < n; i++) {
    const cite = claims.nth(i).getByTestId('citation');
    await expect(cite).toHaveCount(1);
    await expect(cite).toHaveAttribute('href', /^#(trace-|policy-)/);
  }
  await expect(page.getByTestId('summary')).toContainText('policy F-2');
  await expect(page.getByTestId('summary')).toContainText('WH/OUT/04104');

  // Clicking a policy citation reveals the clause text it points to.
  await page.getByTestId('summary').getByRole('link', { name: 'policy F-2' }).click();
  await expect(page.locator('#policy-F-2')).toContainText('no first scan within 48 hours');

  await expect(page.getByTestId('recommendation')).toContainText('Contact carrier + send customer delay notice');
});
