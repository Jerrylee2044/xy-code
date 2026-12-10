import { useIsolatedTestProcess } from '@xy-code/testkit/vitest/preset';

useIsolatedTestProcess({ keep: ['XY_CODE_SERVER_URL', 'XY_CODE_SERVER_E2E_REPORT_DIR', 'XY_CODE_SERVER_E2E_CASE_NAME'] });
