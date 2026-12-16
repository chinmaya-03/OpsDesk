import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Tests run in Node (not a browser).
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // Fake settings, so tests never read the real .env and never touch the real database.
    // src/config/env.js refuses to start without MONGO_URI and JWT_SECRET, so we provide test values.
    // (Integration tests connect to their own throwaway in-memory database instead of MONGO_URI.)
    env: {
      NODE_ENV: 'test',
      MONGO_URI: 'mongodb://not-used-in-tests',
      JWT_SECRET: 'test-secret-only-for-automated-tests',
      JWT_EXPIRES_IN: '1h',
    },
    // The first integration run downloads a MongoDB binary, which can take a while.
    hookTimeout: 120000,
    testTimeout: 20000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      // server.js and db.js only start the real app; scripts are one-off admin tools.
      exclude: ['src/server.js', 'src/config/db.js'],
      // projectRoot writes full paths like backend/src/app.js, which SonarQube needs.
      reporter: ['text', 'html', ['lcov', { projectRoot: '..' }]],
      // `npm run coverage` fails if coverage drops below these numbers (today: ~90% lines).
      thresholds: { lines: 85, statements: 85, functions: 85, branches: 75 },
    },
  },
});
