import { createXYCodeHarness, resolveXYCodeHome } from '@xy-code/xy-code-sdk';

import { createXYCodeHostIdentity } from '#/cli/host-identity';

import type { UpdateChannel } from './types';

export async function loadConfiguredUpdateChannel(version: string): Promise<UpdateChannel | null | undefined> {
  const harness = createXYCodeHarness({
    homeDir: resolveXYCodeHome(),
    identity: createXYCodeHostIdentity(version),
  });
  try {
    const config = await harness.getConfig();
    return config.updateChannel;
  } catch {
    return null;
  } finally {
    await harness.close().catch(() => {});
  }
}
