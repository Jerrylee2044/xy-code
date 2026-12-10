import { useIsolatedTestProcess } from '@xy-code/testkit/vitest/preset';

useIsolatedTestProcess({ keep: ['KIMI_E2E'], set: { KIMI_LOG_LEVEL: 'off' } });
