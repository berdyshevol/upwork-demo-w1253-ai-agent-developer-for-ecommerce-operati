import { test, expect } from '@playwright/test';
import { openCase } from './helpers';

// AC (FR2): opening any case shows a visible trace of the tool calls and the data each returned.
test('opening any case shows the tool calls the agent made with their inputs and returned data', async ({ page }) => {
  for (const id of ['1001', '1002', '1003', '1004', '1005', '1006', '1007', '1008']) {
    await openCase(page, id);
    const steps = page.getByTestId('trace-step');
    expect(await steps.count()).toBeGreaterThanOrEqual(2);
    const first = steps.first();
    await expect(first.getByText('Input', { exact: true })).toBeVisible();
    await expect(first.getByText('Returned', { exact: true })).toBeVisible();
  }
  // Case #1004 is a Shopify order: the trace shows Shopify, Odoo and tracking calls, with real returned data.
  await openCase(page, '1004');
  const trace = page.getByTestId('trace');
  await expect(trace).toContainText('getShopifyOrder');
  await expect(trace).toContainText('getOdooSaleOrder');
  await expect(trace).toContainText('getShipmentTracking');
  await expect(trace).toContainText('WH/OUT/04104');
  await expect(trace).toContainText('label_created');
});
