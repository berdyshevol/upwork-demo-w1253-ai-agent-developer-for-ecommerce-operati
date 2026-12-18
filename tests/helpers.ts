import { expect, type Page } from '@playwright/test';

export const HINT = 'Choose a provider and paste your API key in Settings to enable live AI.';

/** Open a case and wait for the agent run to finish (seeded or mock engine). */
export async function openCase(page: Page, id: string) {
  await page.goto(`/cases/${id}`);
  await expect(page.getByTestId('agent-result')).toBeVisible();
}
