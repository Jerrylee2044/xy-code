import { useIsolatedTestProcess } from '@xy-code/testkit/vitest/preset';

useIsolatedTestProcess({ keep: ['XY_CODE_E2E'], set: { XY_CODE_LOG_LEVEL: 'off' } });
