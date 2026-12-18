import { test, expect } from '@playwright/test';
import { openCase } from './helpers';

// AC (FR6): #1007 abstains with a stated reason and offers no executable action.
test('case #1007 abstains with a stated reason and offers no executable action', async ({ page }) => {
  await openCase(page, '1007');
  const abstain = page.getByTestId('abstain');
  await expect(abstain).toContainText('Abstain — needs human review');
  await expect(abstain).toContainText('systems conflict; refund state unverifiable');
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  await expect(page.getByTestId('recommendation')).toHaveCount(0);
});

// Edge case (FR6): missing Odoo record — the agent must not guess.
test('case #1006 with a missing Odoo record abstains instead of guessing', async ({ page }) => {
  await openCase(page, '1006');
  await expect(page.getByTestId('abstain')).toContainText('Abstain — needs human review');
  await expect(page.getByTestId('abstain')).toContainText('Odoo');
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
});
