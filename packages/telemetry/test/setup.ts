import { useIsolatedTestProcess } from '@xy-code/testkit/vitest/preset';

useIsolatedTestProcess({ set: { KIMI_DISABLE_TELEMETRY: undefined } });
