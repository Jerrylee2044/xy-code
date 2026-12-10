import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockLoginDeepSeek } = vi.hoisted(() => ({ mockLoginDeepSeek: vi.fn() }));

vi.mock('#/utils/deepseek-account', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/utils/deepseek-account')>();
  return { ...actual, loginDeepSeekAccount: mockLoginDeepSeek };
});

vi.mock('#/utils/open-url', () => ({ openUrl: vi.fn() }));

import { handleLoginCommand, handleLogoutCommand } from '#/tui/commands/auth';
import type { SlashCommandHost } from '#/tui/commands/dispatch';

interface HarnessStub {
  config: { providers: Record<string, unknown>; models: Record<string, unknown>; defaultModel?: string };
  getConfig: ReturnType<typeof vi.fn>;
  setConfig: ReturnType<typeof vi.fn>;
  removeProvider: ReturnType<typeof vi.fn>;
}

function makeHost(config: HarnessStub['config'] = { providers: {}, models: {} }) {
  const harness: HarnessStub = {
    config,
    getConfig: vi.fn(async () => harness.config),
    setConfig: vi.fn(async (patch: HarnessStub['config']) => {
      harness.config = patch;
      return patch;
    }),
    removeProvider: vi.fn(async () => harness.config),
  };
  const host = {
    harness,
    state: { appState: { version: '2.9.1', model: '', availableModels: {}, availableProviders: {} } },
    authFlow: {
      refreshConfigAfterLogin: vi.fn(async () => undefined),
      refreshConfigAfterLogout: vi.fn(async () => undefined),
    },
    showStatus: vi.fn(),
    showError: vi.fn(),
    track: vi.fn(),
    beginAuthBlock: vi.fn(() => () => undefined),
    cancelInFlight: undefined as (() => void) | undefined,
  };
  return { harness, host };
}

describe('DeepSeek account commands', () => {
  beforeEach(() => {
    mockLoginDeepSeek.mockReset();
  });

  it('saves the DeepSeek provider after a successful login', async () => {
    mockLoginDeepSeek.mockResolvedValue('token-abc');
    const { harness, host } = makeHost();

    await handleLoginCommand(host as unknown as SlashCommandHost);

    expect(harness.setConfig).toHaveBeenCalledTimes(1);
    const provider = harness.config.providers['deepseek-account'] as {
      customHeaders?: Record<string, string>;
    };
    expect(provider.customHeaders?.['x-dsh-auth-token']).toBe('token-abc');
    expect(harness.config.defaultModel).toBe('deepseek-account/deepseek-flash');
    expect(host.authFlow.refreshConfigAfterLogin).toHaveBeenCalledOnce();
    expect(host.showStatus).toHaveBeenCalledWith('Logged in to DeepSeek account.', 'success');
    expect(host.track).toHaveBeenCalledWith('login', { provider: 'deepseek-account', method: 'oauth' });
  });

  it('reports an existing session without opening the browser again', async () => {
    const { host } = makeHost({
      providers: {
        'deepseek-account': { type: 'anthropic', customHeaders: { 'x-dsh-auth-token': 'existing' } },
      },
      models: {},
    });

    await handleLoginCommand(host as unknown as SlashCommandHost);

    expect(mockLoginDeepSeek).not.toHaveBeenCalled();
    expect(host.showStatus).toHaveBeenCalledWith(
      'Already logged in to DeepSeek account. Model configuration refreshed.',
      'success',
    );
  });

  it('reports cancellation and leaves the config untouched', async () => {
    const { harness, host } = makeHost();
    mockLoginDeepSeek.mockImplementation(async () => {
      host.cancelInFlight?.();
      throw new Error('cancelled');
    });

    await handleLoginCommand(host as unknown as SlashCommandHost);

    expect(harness.setConfig).not.toHaveBeenCalled();
    expect(host.showStatus).toHaveBeenCalledWith('Login cancelled.');
  });

  it('reports a failed login', async () => {
    mockLoginDeepSeek.mockRejectedValue(new Error('auth-failed'));
    const { harness, host } = makeHost();

    await handleLoginCommand(host as unknown as SlashCommandHost);

    expect(harness.setConfig).not.toHaveBeenCalled();
    expect(host.showError).toHaveBeenCalledWith('Login failed: auth-failed');
  });

  it('removes the DeepSeek provider on logout', async () => {
    const { harness, host } = makeHost({
      providers: {
        'deepseek-account': { type: 'anthropic', customHeaders: { 'x-dsh-auth-token': 'token' } },
      },
      models: { 'deepseek-account/deepseek-flash': { provider: 'deepseek-account' } },
      defaultModel: 'deepseek-account/deepseek-flash',
    });

    await handleLogoutCommand(host as unknown as SlashCommandHost);

    expect(harness.config.providers['deepseek-account']).toBeUndefined();
    expect(harness.config.models['deepseek-account/deepseek-flash']).toBeUndefined();
    expect(host.showStatus).toHaveBeenCalledWith('Logged out from DeepSeek account.');
  });

  it('reports nothing to log out when the provider is absent', async () => {
    const { harness, host } = makeHost();

    await handleLogoutCommand(host as unknown as SlashCommandHost);

    expect(harness.setConfig).not.toHaveBeenCalled();
    expect(host.showStatus).toHaveBeenCalledWith('Nothing to logout.');
  });
});
