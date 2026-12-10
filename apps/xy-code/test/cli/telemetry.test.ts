import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetXYCodeRegionCache } from '#/utils/region';

const mocks = vi.hoisted(() => ({
  initializeTelemetry: vi.fn(),
  createXYCodeDeviceId: vi.fn(() => 'device-123'),
  resolveXYCodeHome: vi.fn(() => '/home/.xy-code'),
  resolveConfigPath: vi.fn(() => '/home/.xy-code/config.toml'),
  loadRuntimeConfigSafe: vi.fn(
    (): {
      config: { defaultModel?: string; telemetry?: boolean };
      fileError: Error | undefined;
    } => ({
      config: { defaultModel: 'xycode-k2', telemetry: true },
      fileError: undefined,
    }),
  ),
  getCachedAccessToken: vi.fn(async () => 'tok'),
}));

vi.mock('@xy-code/telemetry', () => ({
  initializeTelemetry: mocks.initializeTelemetry,
  flushTelemetry: vi.fn(async () => {}),
  setTelemetryContext: vi.fn(),
  track: vi.fn(),
  withTelemetryContext: vi.fn(),
}));

vi.mock('@xy-code/xy-code-oauth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xy-code/xy-code-oauth')>();
  return {
    ...actual,
    createXYCodeDeviceId: mocks.createXYCodeDeviceId,
    XY_CODE_PROVIDER_NAME: 'managed:xy-code',
  };
});

vi.mock('@xy-code/xy-code-sdk/lite', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xy-code/xy-code-sdk/lite')>();
  return {
    ...actual,
    resolveXYCodeHome: mocks.resolveXYCodeHome,
    resolveConfigPath: mocks.resolveConfigPath,
    loadRuntimeConfigSafe: mocks.loadRuntimeConfigSafe,
    XYCodeAuthFacade: vi.fn(function () {
      return { getCachedAccessToken: mocks.getCachedAccessToken };
    }),
  };
});

describe('initializeServerTelemetry', () => {
  beforeEach(() => {
    vi.stubEnv('XY_CODE_OAUTH_HOST', 'https://auth.xycode.com');
    resetXYCodeRegionCache();
    mocks.initializeTelemetry.mockClear();
    mocks.loadRuntimeConfigSafe.mockClear();
    mocks.loadRuntimeConfigSafe.mockReturnValue({
      config: { defaultModel: 'xycode-k2', telemetry: true },
      fileError: undefined,
    });
  });

  afterEach(() => {
    resetXYCodeRegionCache();
  });

  it('configures the sink with ui_mode="web" and the CLI product identity', async () => {
    const { initializeServerTelemetry } = await import('#/cli/telemetry');
    const client = initializeServerTelemetry({ version: '1.2.3' });
    expect(mocks.initializeTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({
        appName: 'xy-code-cli',
        version: '1.2.3',
        uiMode: 'web',
        model: 'xycode-k2',
        enabled: true,
        deviceId: 'device-123',
        homeDir: '/home/.xy-code',
      }),
    );
    expect(client).toEqual(
      expect.objectContaining({
        track: expect.any(Function),
        withContext: expect.any(Function),
        setContext: expect.any(Function),
      }),
    );
  }, 20000);

  it('disables telemetry when config.toml sets telemetry = false', async () => {
    mocks.loadRuntimeConfigSafe.mockReturnValue({
      config: { defaultModel: 'xycode-k2', telemetry: false },
      fileError: undefined,
    });
    const { initializeServerTelemetry } = await import('#/cli/telemetry');
    initializeServerTelemetry({ version: '1.2.3' });

    expect(mocks.initializeTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false }),
    );
  });

  it('degrades to enabled with no model when config is unreadable', async () => {
    mocks.loadRuntimeConfigSafe.mockReturnValue({
      config: {},
      fileError: new Error('bad toml'),
    });
    const { initializeServerTelemetry } = await import('#/cli/telemetry');
    initializeServerTelemetry({ version: '1.2.3' });

    expect(mocks.initializeTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, model: undefined }),
    );
  });
});
