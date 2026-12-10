import { join } from 'node:path';

import { ClientConfigClient } from '@moonshot-ai/xy-code-product/client-configs/node';

import { getCacheDir } from '#/utils/paths';
import { currentKimiRegion } from '#/utils/region';

export const clientConfigs = new ClientConfigClient({
  region: currentKimiRegion,
  baseUrlOverride: () => process.env['XY_CODE_BASE_URL'],
  cacheDir: () => join(getCacheDir(), 'client-configs'),
});
