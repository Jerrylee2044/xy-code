import { useIsolatedTestProcess } from '@xy-code/testkit/vitest/preset';

useIsolatedTestProcess({ set: { KIMI_LOG_LEVEL: 'off' } });
