import { resetObservationScopes } from './observationScope';

import type { Translator } from '@xy-code/app-core/contracts';

export interface XYCodeClientDeps {
  t: Translator;
}

const defaultDeps: XYCodeClientDeps = {
  t: (key) => key,
};

let currentDeps: XYCodeClientDeps = defaultDeps;

export function setXYCodeClientDeps(deps: XYCodeClientDeps): void {
  resetObservationScopes();
  currentDeps = deps;
}

export function resetXYCodeClientDeps(): void {
  resetObservationScopes();
  currentDeps = defaultDeps;
}

export function t(key: string, params?: Record<string, unknown>): string {
  return currentDeps.t(key, params);
}
