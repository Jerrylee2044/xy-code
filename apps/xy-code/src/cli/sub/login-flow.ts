import { createXYCodeHarness } from '@xy-code/xy-code-sdk';

import { finalizeHeadlessRun } from '#/cli/headless-exit';
import { createXYCodeHostIdentity } from '#/cli/host-identity';
import { CLI_CLIENT_KIND } from '#/constant/app';
import {
  applyDeepSeekAccount,
  loginDeepSeekAccount,
  removeDeepSeekAccount,
  type DeepSeekConfigShape,
} from '#/utils/deepseek-account';
import { openUrl } from '#/utils/open-url';
import { getDataDir } from '#/utils/paths';

interface LoginHarness {
  getConfig(): Promise<DeepSeekConfigShape>;
  setConfig(patch: DeepSeekConfigShape): Promise<unknown>;
}

function createLoginHarness(): LoginHarness {
  return createXYCodeHarness({
    homeDir: getDataDir(),
    identity: createXYCodeHostIdentity(),
    uiMode: 'cli',
    clientKind: CLI_CLIENT_KIND,
  }) as unknown as LoginHarness;
}

export async function runLoginFlow(): Promise<void> {
  const controller = new AbortController();
  process.once('SIGINT', () => {
    controller.abort();
  });
  let exitCode = 1;
  try {
    const harness = createLoginHarness();
    const token = await loginDeepSeekAccount({
      version: createXYCodeHostIdentity().version,
      signal: controller.signal,
      onAuthorizeUrl: (url) => {
        process.stderr.write(
          ['', `Opening browser for DeepSeek account login: ${url}`, 'Waiting for authorization to complete…', ''].join(
            '\n',
          ),
        );
        try {
          openUrl(url);
        } catch {}
      },
    });
    const config = await harness.getConfig();
    applyDeepSeekAccount(config, token);
    await harness.setConfig(config);
    process.stderr.write('Logged in to DeepSeek account.\n');
    exitCode = 0;
  } catch (error) {
    if (controller.signal.aborted) {
      process.stderr.write('Login cancelled.\n');
    } else {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`Login failed: ${message}\n`);
    }
  }
  process.exitCode = exitCode;
  await finalizeHeadlessRun(process, [process.stdout, process.stderr], () => exitCode);
}

export async function runLogoutFlow(): Promise<void> {
  let exitCode = 1;
  try {
    const harness = createLoginHarness();
    const config = await harness.getConfig();
    if (!removeDeepSeekAccount(config)) {
      process.stderr.write('Nothing to log out.\n');
    } else {
      await harness.setConfig(config);
      process.stderr.write('Logged out from DeepSeek account.\n');
    }
    exitCode = 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Logout failed: ${message}\n`);
  }
  process.exitCode = exitCode;
  await finalizeHeadlessRun(process, [process.stdout, process.stderr], () => exitCode);
}
