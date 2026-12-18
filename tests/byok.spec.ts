import { test, expect } from '@playwright/test';
import { HINT } from './helpers';

// BYOK gate: no key and no shared fallback -> seeded result plus the Settings hint.
test('without a key the agent still answers from the seeded fallback and shows the BYOK hint', async ({ page }) => {
  await page.goto('/cases/1004');
  await expect(page.getByTestId('agent-result')).toBeVisible();
  await expect(page.getByText(HINT)).toBeVisible();
  await expect(page.getByTestId('engine')).toContainText('Seeded fallback');
});

// BYOK happy path: a saved key drives the live tool-calling loop (mock provider in tests).
test('settings saves a provider key and the case agent then runs the tool-calling loop on that model', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByLabel('Anthropic API key')).toBeVisible();
  await page.getByLabel('Provider').selectOption('openai');
  await expect(page.getByLabel('OpenAI API key')).toBeVisible();
  await expect(page.getByLabel('Model')).toHaveValue('gpt-4o-mini');
  await page.getByLabel('Provider').selectOption('anthropic');
  await expect(page.getByLabel('Model')).toHaveValue('claude-haiku-4-5');

  await page.getByLabel('Anthropic API key').fill('sk-ant-example');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved in this browser only.')).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('byok') ?? 'null'));
  expect(saved).toEqual({ provider: 'anthropic', apiKey: 'sk-ant-example', model: 'claude-haiku-4-5' });

  // Swap in the test-only mock provider so no real provider is called.
  await page.evaluate(() => localStorage.setItem('byok', JSON.stringify({ provider: 'mock', apiKey: 'test', model: 'mock' })));
  await page.goto('/cases/1004');
  await expect(page.getByTestId('agent-result')).toBeVisible();
  await expect(page.getByTestId('engine')).toContainText('Your key · mock/mock');
  await expect(page.getByText(/Choose a provider and paste your API key/)).toHaveCount(0);
  await expect(page.getByTestId('classification')).toHaveText('fulfillment_delay');
  await expect(page.getByTestId('trace')).toContainText('getOdooSaleOrder');

  // The guard still applies to the model's proposal on the live path.
  await page.goto('/cases/1008');
  await expect(page.getByTestId('guard-blocked')).toContainText('issue_full_refund');

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Clear' }).click();
  expect(await page.evaluate(() => localStorage.getItem('byok'))).toBeNull();
});
