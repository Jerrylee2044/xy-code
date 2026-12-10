/// <reference types="vite/client" />

import '@xy-code/vite-preset/icons';
import '@xy-code/vite-preset/worker';

declare global {
  const __XY_CODE_DEV_PROXY_TARGET__: string;

  const __XY_CODE_DEV_BACKENDS__: { default: string; multi: string };

  const __XY_CODE_CLIENT_VERSION__: string;

  const __XY_CODE_DESKTOP__: boolean;

  const __XY_CODE_BUILD_TIME__: string;

  const __XY_CODE_COMMIT_SHA__: string;

  const __XY_CODE_BRANCH__: string;
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;
  export default component;
}
