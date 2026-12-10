import type { HostCompatFingerprint } from '../shared/pr-preview';

declare global {
  const __XY_CODE_CORE_VERSION__: string;
  const __XY_CODE_HOST_COMPAT__: HostCompatFingerprint;
}

export {};
