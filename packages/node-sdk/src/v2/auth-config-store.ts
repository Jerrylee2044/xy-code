import { isDeepStrictEqual } from 'node:util';

import type { IConfigService } from '@xy-code/agent-core-v2';
import {
  MANAGED_CONFIG_SECTIONS,
  readUserManagedConfigShape,
} from '@xy-code/agent-core-v2/features/auth/managedConfigShape';
import type { ManagedXYCodeConfigShape } from '@xy-code/xy-code-oauth';

import type { XYCodeAuthConfigStore } from '#/auth';
import { invalidConfigForUpdateError } from '#/config/index';

const MANAGED_KEYS: ReadonlySet<string> = new Set(MANAGED_CONFIG_SECTIONS);

export function engineAuthConfigStore(
  configPath: string,
  config: () => IConfigService,
): XYCodeAuthConfigStore {
  const readSnapshots = new WeakMap<ManagedXYCodeConfigShape, ManagedXYCodeConfigShape>();
  return {
    read: async () => {
      const service = config();
      await service.reload();
      try {
        for (const section of MANAGED_CONFIG_SECTIONS) service.assertValid(section);
      } catch (error) {
        throw invalidConfigForUpdateError(configPath, error);
      }
      const snapshot = readUserManagedConfigShape(service);
      const shape = structuredClone(snapshot);
      readSnapshots.set(shape, structuredClone(snapshot));
      return shape;
    },
    write: async (next) => {
      const snapshot = readSnapshots.get(next);
      if (snapshot === undefined) {
        throw new Error('XYCode auth config can only be written from the object read returned.');
      }
      const unmanaged = Object.keys(next).filter(
        (key) => !MANAGED_KEYS.has(key) && next[key] !== undefined,
      );
      if (unmanaged.length > 0) {
        throw new Error(`XYCode auth cannot write config keys: ${unmanaged.join(', ')}.`);
      }
      const changed = MANAGED_CONFIG_SECTIONS.filter(
        (section) => !isDeepStrictEqual(snapshot[section], next[section]),
      );
      await config().replaceSections(
        Object.fromEntries(changed.map((section) => [section, next[section]])),
      );
    },
  };
}
