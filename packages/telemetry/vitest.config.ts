import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'xycode-telemetry',
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
  },
});
