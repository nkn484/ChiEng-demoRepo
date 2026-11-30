const { defineConfig } = require('@playwright/test');

const origin = 'http://127.0.0.1:8765';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.smoke.spec.cjs',
  use: {
    baseURL: origin,
    browserName: 'chromium',
    launchOptions: executablePath ? { executablePath } : {},
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run build && python3 -m http.server 8765 --bind 127.0.0.1 --directory dist/preview',
    url: origin + '/index.html',
    reuseExistingServer: false,
  },
});
