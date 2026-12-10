import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { xyCodeCliEnv, UNIT_TEST_SWITCHES, type TestHome } from '@xy-code/testkit/fixtures';

import type { XYCodeAccount } from '../support/verbs';

const USER_DEFAULTS: Readonly<Record<string, undefined>> = Object.fromEntries(Object.keys(UNIT_TEST_SWITCHES).map((name) => [name, undefined]));

export function clockFileOf(home: TestHome): string {
  return join(home.root, 'clock.txt');
}

export function productEnv(home: TestHome, account: XYCodeAccount | undefined, set: Readonly<Record<string, string | undefined>> = {}): Record<string, string> {
  const clock = clockFileOf(home);
  const services = account === undefined ? {} : { XY_CODE_BASE_URL: account.baseUrl, XY_CODE_OAUTH_HOST: account.oauthHost };
  return xyCodeCliEnv(home, { ...USER_DEFAULTS, ...(existsSync(clock) ? { XY_CODE_CLOCK_FILE: clock } : {}), ...services, ...set });
}
