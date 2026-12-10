import {
  applyDeepSeekAccount,
  deepSeekProviderId,
  hasDeepSeekAccount,
  loginDeepSeekAccount,
  removeDeepSeekAccount,
  type DeepSeekConfigShape,
} from '#/utils/deepseek-account';
import { openUrl } from '#/utils/open-url';

import type { SlashCommandHost } from './dispatch';
import { formatErrorMessage } from '../utils/event-payload';

export async function handleLoginCommand(host: SlashCommandHost): Promise<void> {
  const releaseAuthBlock = host.beginAuthBlock();
  const controller = new AbortController();
  host.cancelInFlight = () => {
    controller.abort();
  };
  try {
    const current = (await host.harness.getConfig({ reload: true })) as unknown as DeepSeekConfigShape;
    if (hasDeepSeekAccount(current)) {
      host.showStatus('Already logged in to DeepSeek account. Model configuration refreshed.', 'success');
      await host.authFlow.refreshConfigAfterLogin();
      return;
    }
    host.showStatus('Opening browser for DeepSeek account login…');
    const token = await loginDeepSeekAccount({
      version: host.state?.appState.version ?? '0.0.0',
      signal: controller.signal,
      onAuthorizeUrl: (url) => {
        try {
          openUrl(url);
        } catch {}
      },
    });
    const config = (await host.harness.getConfig()) as unknown as DeepSeekConfigShape;
    applyDeepSeekAccount(config, token);
    await host.harness.setConfig(config as Parameters<typeof host.harness.setConfig>[0]);
    await host.authFlow.refreshConfigAfterLogin();
    host.track('login', { provider: deepSeekProviderId(), method: 'oauth' });
    host.showStatus('Logged in to DeepSeek account.', 'success');
  } catch (error) {
    if (controller.signal.aborted) {
      host.showStatus('Login cancelled.');
      return;
    }
    host.showError(`Login failed: ${formatErrorMessage(error)}`);
  } finally {
    host.cancelInFlight = undefined;
    releaseAuthBlock();
  }
}

export async function handleLogoutCommand(host: SlashCommandHost): Promise<void> {
  try {
    const config = (await host.harness.getConfig({ reload: true })) as unknown as DeepSeekConfigShape;
    if (!removeDeepSeekAccount(config)) {
      host.showStatus('Nothing to logout.');
      return;
    }
    await host.harness.setConfig(config as Parameters<typeof host.harness.setConfig>[0]);
    host.track('logout', { provider: deepSeekProviderId(), trigger: 'user' });
    await host.authFlow.refreshConfigAfterLogout();
    host.showStatus('Logged out from DeepSeek account.');
  } catch (error) {
    host.showError(`Logout failed: ${formatErrorMessage(error)}`);
  }
}
