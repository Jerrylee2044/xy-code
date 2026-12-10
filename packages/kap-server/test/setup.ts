import { useIsolatedTestProcess } from '@xy-code/testkit/vitest/preset';

import { PRODUCT_DEFAULT_READ_MODEL } from './helpers/readModel';

useIsolatedTestProcess({ set: PRODUCT_DEFAULT_READ_MODEL });
