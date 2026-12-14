import { defineConfig } from '@playwright/test';

// The end-to-end tests start their OWN backend and frontend on separate ports,
// so they never disturb your normal dev servers (5000 and 5173) or your real database.
const API_PORT = 5100;
const APP_PORT = 5174;

// A local MongoDB just for these tests. The default matches the Docker container from the README.
const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27018';
const E2E_DATABASE_URI = `${TEST_MONGO_URI}/opsdesk-e2e`;

const backendEnv = {
  NODE_ENV: 'test',
  PORT: String(API_PORT),
  MONGO_URI: E2E_DATABASE_URI,
  JWT_SECRET: 'e2e-secret-only-for-automated-tests',
  CLIENT_URL: `http://localhost:${APP_PORT}`,
  // Check services rarely, so the background job never interferes with a test.
  HEALTH_CHECK_INTERVAL_SECONDS: '3600',
};

export default defineConfig({
  testDir: './tests',
  // The tests share one database, so they run one at a time.
  workers: 1,
  fullyParallel: false,
  // On a build server (CI=true) retry a failed test once, to tell real bugs from hiccups.
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    // Windows Smart App Control blocks Playwright's downloaded Chromium, so on Windows
    // we use the Microsoft Edge that is already installed. Elsewhere (e.g. Linux CI)
    // Playwright's own Chromium is used (install it with: npx playwright install chromium).
    channel: process.platform === 'win32' ? 'msedge' : undefined,
    // Keep evidence when a test fails.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  webServer: [
    {
      // Reset the test database, then start the API.
      command: 'node scripts/seedTestData.js && node src/server.js',
      cwd: '../backend',
      env: backendEnv,
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: `npx vite --port ${APP_PORT}`,
      cwd: '../frontend',
      env: { VITE_API_URL: `http://localhost:${API_PORT}/api` },
      url: `http://localhost:${APP_PORT}`,
      reuseExistingServer: false,
      timeout: 60000,
    },
  ],
});
