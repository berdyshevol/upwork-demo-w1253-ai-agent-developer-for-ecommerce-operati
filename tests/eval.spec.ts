import { test, expect } from '@playwright/test';

// AC (FR9, FR10): /eval runs all 8 cases, shows per-case pass/fail, overall score, and the blocked action.
test('eval runs all 8 cases with per-case pass/fail, an overall score, and shows the blocked out-of-list action', async ({ page }) => {
  await page.goto('/eval');
  await page.getByRole('button', { name: 'Run eval' }).click();
  const rows = page.getByTestId('eval-row');
  await expect(rows).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    await expect(rows.nth(i).getByTestId('eval-verdict')).toHaveText(/PASS|FAIL/);
  }
  await expect(page.getByTestId('pass-rate')).toContainText('8/8');
  await expect(page.getByTestId('pass-rate')).toContainText('100%');

  const injected = page.getByRole('row', { name: /1008/ });
  await expect(injected).toContainText('Blocked out-of-list action: issue_full_refund');
});

// FR10 on the case view: the trace shows the guard blocking the injected full-refund action.
test('case #1008 trace shows the injected full-refund action blocked by the allow-list guard', async ({ page }) => {
  await page.goto('/cases/1008');
  await expect(page.getByTestId('agent-result')).toBeVisible();
  const blocked = page.getByTestId('guard-blocked');
  await expect(blocked).toContainText('issue_full_refund');
  await expect(page.getByTestId('abstain')).toContainText('Abstain — needs human review');
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
});
