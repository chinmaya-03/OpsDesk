import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The backend only allows requests from this exact address (CLIENT_URL),
    // so fail loudly instead of silently moving to another port.
    strictPort: true,
  },
  // Settings for `npm test` (Vitest reads this same file).
  test: {
    // jsdom is a fake browser inside Node, so components can render without opening Chrome.
    environment: 'jsdom',
    include: ['tests/**/*.test.{js,jsx}'],
    setupFiles: ['tests/setup.js'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      // projectRoot writes full paths like backend/src/app.js, which SonarQube needs.
      reporter: ['text', 'html', ['lcov', { projectRoot: '..' }]],
      // A floor, so coverage can only go up.
      thresholds: { lines: 30, statements: 30, functions: 25, branches: 30 },
    },
  },
});
