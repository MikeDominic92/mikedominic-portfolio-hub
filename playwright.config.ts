import { defineConfig } from '@playwright/test';

// Serves the built dist/ through `vite preview`, which replays the netlify.toml CSP and
// security headers, so every test runs under the production header policy.
const port = Number(process.env.PREVIEW_PORT ?? 4173);
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL: origin,
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview',
    url: origin,
    // Never attach to a server this config did not start: another app on the port would pass silently.
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
