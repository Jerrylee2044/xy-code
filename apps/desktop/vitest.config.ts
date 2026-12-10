import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { xyCodeRendererViteConfig } from '@xy-code/vite-preset';
import { XY_CODE_CORE_VERSION } from './scripts/xy-code-core-version.mjs';
import { HOST_COMPAT } from './scripts/pr-preview-compat.mjs';

const preset = xyCodeRendererViteConfig({
  root: fileURLToPath(new URL('./src/renderer', import.meta.url)),
  iconsDir: fileURLToPath(
    new URL('./src/icons/xycode', import.meta.resolve('@xy-code/app-ui/package.json')),
  ),
});

export default defineConfig({
  plugins: preset.plugins,
  assetsInclude: preset.assetsInclude,
  define: {
    __XY_CODE_CORE_VERSION__: JSON.stringify(XY_CODE_CORE_VERSION),
    __XY_CODE_HOST_COMPAT__: JSON.stringify(HOST_COMPAT),
  },
  resolve: {
    alias: {
      'katex/dist/contrib/mhchem': 'katex/contrib/mhchem',
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    globalSetup: ['tests/globalSetup.ts'],
    setupFiles: ['tests/setup.ts'],
    server: {
      deps: {
        inline: [/markstream-vue/],
      },
    },
  },
});
