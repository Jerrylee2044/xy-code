import { pathToFileURL } from 'node:url';

import { TestkitError } from '#/errors';
import { testEnv } from '#/fixtures/env';
import { osHomeEnv, type TestHome } from '#/fixtures/home';
import type { FetchStub } from '#/fixtures/network';
import type { NodeCommand } from '#/fixtures/process';
import { repoPath } from '#/fixtures/repo';

export const XY_CODE_SERVICE_URL = 'http://xy-code-services.example.test';

export const CLI_BUILD_ENV = 'TESTKIT_CLI_BUILD';

export type XYCodeCliBuild = 'source' | 'dist';

export function xyCodeServiceStubs(): FetchStub[] {
  return ['client_configs', 'resource_configs'].map((name) => ({ method: 'POST', url: `${XY_CODE_SERVICE_URL}/${name}`, status: 404 }));
}

export function xyCodeCliBuild(value: string | undefined = process.env[CLI_BUILD_ENV]): XYCodeCliBuild {
  if (value === undefined || value === '' || value === 'source') return 'source';
  if (value === 'dist') return 'dist';
  throw new TestkitError(`${CLI_BUILD_ENV} must be "source" or "dist", got ${JSON.stringify(value)}`);
}

export function xyCodeCliCommand(build: XYCodeCliBuild = xyCodeCliBuild()): NodeCommand {
  if (build === 'dist') return { entry: repoPath('apps', 'xy-code', 'dist', 'main.mjs') };
  return {
    entry: repoPath('apps', 'xy-code', 'src', 'main.ts'),
    imports: [import.meta.resolve('tsx'), pathToFileURL(repoPath('build', 'register-raw-text-loader.mjs')).href],
    env: {
      TSX_TSCONFIG_PATH: repoPath('apps', 'xy-code', 'tsconfig.dev.json'),
      XY_CODE_DEV_SERVER: '1',
    },
  };
}

export function xyCodeCliEnv(home: TestHome, set: Readonly<Record<string, string | undefined>> = {}): Record<string, string> {
  return testEnv({
    set: {
      ...osHomeEnv(home.home),
      XY_CODE_HOME: home.dataDir,
      XY_CODE_BASE_URL: XY_CODE_SERVICE_URL,
      XY_CODE_NO_AUTO_UPDATE: '1',
      XY_CODE_TRUST_WORKSPACE: '1',
      ...set,
    },
  });
}
