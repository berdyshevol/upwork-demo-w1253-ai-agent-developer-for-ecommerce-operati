import { test, expect } from '@playwright/test';
import { openCase } from './helpers';

// AC (FR7, FR8): nothing reaches Executed until Approve; decision survives a reload in the audit log.
test('a case is only marked Executed after the reviewer clicks Approve, and the decision survives a reload', async ({ page }) => {
  await openCase(page, '1004');
  await expect(page.getByTestId('case-status')).toHaveText('Awaiting review');
  await expect(page.getByTestId('audit-log')).toContainText('No reviewer decisions yet');

  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByTestId('case-status')).toHaveText('Executed (simulated)');
  await expect(page.getByTestId('audit-log')).toContainText('Approved');
  await expect(page.getByTestId('audit-log')).toContainText('Contact carrier + send customer delay notice');

  await page.reload();
  await expect(page.getByTestId('case-status')).toHaveText('Executed (simulated)');
  await expect(page.getByTestId('audit-log')).toContainText('Approved');
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);

  await page.goto('/');
  await expect(page.getByRole('row', { name: /#1004/ })).toContainText('Executed (simulated)');
  await page.getByLabel('Status').selectOption('executed');
  await expect(page.getByTestId('case-row')).toHaveCount(1);
});

// Edge cases (FR7): Reject never executes; Edit executes only the reviewer's allow-listed choice.
test('Reject does not execute, and Edit executes only the action the reviewer picked from the allow-list', async ({ page }) => {
  await openCase(page, '1002');
  await page.getByRole('button', { name: 'Reject' }).click();
  await expect(page.getByTestId('case-status')).toHaveText('Rejected');
  await expect(page.getByTestId('audit-log')).toContainText('Rejected');

  await openCase(page, '1003');
  await page.getByRole('button', { name: 'Edit' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Action to execute').selectOption('escalate');
  await dialog.getByRole('button', { name: 'Execute edited action' }).click();
  await expect(page.getByTestId('case-status')).toHaveText('Executed (simulated)');
  await expect(page.getByTestId('audit-log')).toContainText('Edited');
  await expect(page.getByTestId('audit-log')).toContainText('Escalate to ops lead');

  await page.reload();
  await expect(page.getByTestId('audit-log')).toContainText('Escalate to ops lead');
  await page.goto('/');
  await expect(page.getByRole('row', { name: /#1002/ })).toContainText('Rejected');
});
