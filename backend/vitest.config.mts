import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    setupFiles: ['./tests/setupEnv.ts'],
    fileParallelism: false,
    hookTimeout: 60000,
    testTimeout: 60000,
  },
});
