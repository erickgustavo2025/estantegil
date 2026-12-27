import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// Câmera falsa do Chromium mostrando o QR da reserva fictícia EG-LUIZA1.
const qrFrame = fileURLToPath(new URL('./tests/fixtures/qr-eg-luiza1.mjpeg', import.meta.url));

// Com E2E_BASE_URL, os testes rodam contra uma pilha já em execução (por exemplo, o compose).
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './tests',
  // Os testes compartilham o mesmo banco de demonstração e o reiniciam a cada teste.
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: external ?? 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    permissions: ['camera'],
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        `--use-file-for-fake-video-capture=${qrFrame}`,
      ],
    },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'android-layout', use: { ...devices['Pixel 7'] } },
  ],
  webServer: external
    ? undefined
    : [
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
          // Na CI, o registro da API explica uma queda no meio dos testes.
          stdout: process.env.CI ? 'pipe' : 'ignore',
        },
      ],
});
