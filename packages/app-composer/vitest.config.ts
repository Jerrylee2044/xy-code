import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { xyCodeRendererViteConfig } from '@xy-code/vite-preset';

const preset = xyCodeRendererViteConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  iconsDir: fileURLToPath(
    new URL('./src/icons/xycode', import.meta.resolve('@xy-code/app-ui/package.json')),
  ),
});

export default defineConfig({
  plugins: preset.plugins,
  assetsInclude: preset.assetsInclude,
  test: {
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
  },
});
