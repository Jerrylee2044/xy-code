import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'xycode-oauth',
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
  },
});
