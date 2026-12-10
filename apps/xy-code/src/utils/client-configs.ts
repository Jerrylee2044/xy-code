import { join } from 'node:path';

import { ClientConfigClient } from '@xy-code/xy-code-product/client-configs/node';

import { getCacheDir } from '#/utils/paths';
import { currentXYCodeRegion } from '#/utils/region';

export const clientConfigs = new ClientConfigClient({
  region: currentXYCodeRegion,
  baseUrlOverride: () => process.env['XY_CODE_BASE_URL'],
  cacheDir: () => join(getCacheDir(), 'client-configs'),
});
