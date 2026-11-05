import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // A API roda em outro processo; o navegador sempre fala com o mesmo endereço.
    // changeOrigin falso mantém o Host do navegador: para a API, a chamada é da mesma origem.
    proxy: { '/api': { target: 'http://127.0.0.1:8081', changeOrigin: false } },
  },
  test: { include: ['src/**/*.test.ts'] },
});
