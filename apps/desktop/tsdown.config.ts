import { defineConfig, type UserConfig } from 'tsdown';
import { browserAotPlugin } from './scripts/browser-aot-plugin.mjs';
import { rawTextPlugin } from './scripts/raw-text-plugin.mjs';
import { XY_CODE_CORE_VERSION } from './scripts/xy-code-core-version.mjs';
import { HOST_COMPAT } from './scripts/pr-preview-compat.mjs';

const isDev = process.env.XY_CODE_DESKTOP_DEV === '1';
const isPreviewBundle = process.env.XY_CODE_DESKTOP_PREVIEW_BUNDLE === '1';
const nativeExternals = ['electron', 'node-pty', 'electron-updater', 'canvas', 'bufferutil', 'utf-8-validate'];

const entries = {
  main: 'src/main/app/index.ts',
  preload: 'src/main/ipc/preload.ts',
  'browser-receipt-worker': 'src/main/browser/browser-receipt-worker.ts',
  'browser-control-preload': 'src/main/browser/browser-control-preload.ts',
  'browser-overlay-preload': 'src/main/browser/browser-overlay-preload.ts',
  shotPreload: 'src/main/screenshot/screenshot-overlay-preload.ts',
  shotPinPreload: 'src/main/screenshot/screenshot-pin-preload.ts',
};

export default defineConfig(Object.entries(entries).map(([name, entry]): UserConfig => ({
  entry: { [name]: entry },
  format: ['cjs'],
  platform: 'node',
  target: 'node20',
  outDir: 'out',
  clean: name === 'main',
  dts: false,
  minify: !isDev,
  fixedExtension: true,
  outputOptions: name === 'main' ? undefined : { codeSplitting: false },
  plugins: [rawTextPlugin(), ...(name.includes('preload') ? [browserAotPlugin()] : [])],
  define: {
    __XY_CODE_CORE_VERSION__: JSON.stringify(XY_CODE_CORE_VERSION),
    __XY_CODE_HOST_COMPAT__: JSON.stringify(HOST_COMPAT),
  },
  deps: {
    alwaysBundle: isPreviewBundle
      ? [/^(?!electron$|node-pty$|electron-updater$|canvas$|bufferutil$|utf-8-validate$)/]
      : [/^@xy-code\//, /^typebox(?:\/|$)/],
    neverBundle: nativeExternals,
    onlyBundle: false,
  },
})));
