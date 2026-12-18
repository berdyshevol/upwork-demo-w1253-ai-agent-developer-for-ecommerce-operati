import { defineConfig, devices } from '@playwright/test';

// PORT lets a busy :3000 be avoided locally (`PORT=3153 pnpm test`); the default stays 3000.
const port = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: { baseURL, ...devices['Desktop Chrome'] },
  webServer: {
    command: `pnpm dev --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // Tests never touch the author's shared LLM endpoint: fallback OFF.
    env: { DEMO_LLM_URL: '' },
  },
});
