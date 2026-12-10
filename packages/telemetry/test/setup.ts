import { useIsolatedTestProcess } from '@xy-code/testkit/vitest/preset';

useIsolatedTestProcess({ set: { XY_CODE_DISABLE_TELEMETRY: undefined } });
