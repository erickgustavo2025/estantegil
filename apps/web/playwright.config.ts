import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  // Os testes compartilham o mesmo banco de demonstração e o reiniciam a cada teste.
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5173', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'android-layout', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: '../../scripts/api-dev.sh',
      url: 'http://127.0.0.1:8081/actuator/health',
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
  ],
});
