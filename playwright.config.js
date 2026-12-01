// Playwright configuration for the shop.alphabooks.vn test suite
// Run: npm start
const { defineConfig } = require('@playwright/test');

// Set HEADLESS=1 to run without opening browser windows (e.g. on a machine without a display)
const HEADLESS = process.env.HEADLESS === '1';

module.exports = defineConfig({
  testDir: './tests',
  // Run one test at a time in a single browser so viewers can follow along
  workers: 1,
  fullyParallel: false,
  // Live website, network may be slow: each test gets up to 3 minutes
  timeout: 180_000,
  expect: { timeout: 15_000 },
  retries: 0,
  // Print results to the terminal and build an HTML report that opens automatically
  reporter: [
    ['list'],
    ['html', { open: HEADLESS ? 'never' : 'always', outputFolder: 'test-report' }],
  ],
  outputDir: 'test-results',
  use: {
    baseURL: 'https://shop.alphabooks.vn',
    // Show a real browser window and slow every action down by 400 ms so it is easy to watch
    headless: HEADLESS,
    launchOptions: { slowMo: HEADLESS ? 0 : 400 },
    viewport: { width: 1366, height: 800 },
    locale: 'vi-VN',
    // Keep a screenshot and a video of every test in the report
    screenshot: 'on',
    video: 'on',
    trace: 'retain-on-failure',
    navigationTimeout: 90_000,
  },
  projects: [
    // Every test runs on Chromium
    { name: 'chromium', use: { browserName: 'chromium' } },
    // TC_NFR_03 (browser compatibility) also runs on Firefox
    { name: 'firefox', use: { browserName: 'firefox' }, grep: /TC_NFR_03/ },
  ],
});
