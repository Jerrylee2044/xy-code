import {
  createXYCodeDeviceId,
  XY_CODE_PROVIDER_NAME,
} from '@xy-code/xy-code-oauth';
import {
  XYCodeAuthFacade,
  loadRuntimeConfigSafe,
  log,
  resolveConfigPath,
  resolveXYCodeHome,
  type XYCodeConfig,
  type TelemetryClient,
} from '@xy-code/xy-code-sdk/lite';

import type { PromptHarness } from './prompt-session';
import {
  flushTelemetry,
  initializeTelemetry,
  setTelemetryContext,
  track,
  withTelemetryContext,
} from '@xy-code/telemetry';

import { CLI_USER_AGENT_PRODUCT, WEB_UI_MODE } from '#/constant/app';
import {
  currentXYCodeProfile,
  currentXYCodeRegionResolution,
  freshXYCodeProfile,
  resolveXYCodeRegionFresh,
} from '#/utils/region';

import { createXYCodeHostIdentity } from './host-identity';

export interface CliTelemetryBootstrap {
  readonly homeDir: string;
  readonly deviceId: string;
  readonly firstLaunch: boolean;
}

export interface InitializeCliTelemetryOptions {
  readonly harness: PromptHarness;
  readonly bootstrap: CliTelemetryBootstrap;
  readonly config: Pick<XYCodeConfig, 'defaultModel' | 'telemetry'>;
  readonly version: string;
  readonly uiMode: string;
  readonly model?: string;
  readonly sessionId?: string;
}

export function createCliTelemetryBootstrap(): CliTelemetryBootstrap {
  let firstLaunch = false;
  const homeDir = resolveXYCodeHome();
  const deviceId = createXYCodeDeviceId(homeDir, {
    onFirstLaunch: () => {
      firstLaunch = true;
    },
  });
  return { homeDir, deviceId, firstLaunch };
}

export function initializeCliTelemetry(options: InitializeCliTelemetryOptions): void {
  const resolution = currentXYCodeRegionResolution();
  initializeTelemetry({
    homeDir: options.harness.homeDir,
    deviceId: options.bootstrap.deviceId,
    enabled: options.config.telemetry !== false,
    appName: CLI_USER_AGENT_PRODUCT,
    version: options.version,
    uiMode: options.uiMode,
    model: options.model ?? options.config.defaultModel,
    sessionId: options.sessionId,
    region: resolution.region,
    regionSource: resolution.source,
    resolveRegion: () => currentXYCodeRegionResolution(),
    endpoint: () => currentXYCodeProfile().telemetryEndpoint,
    getAccessToken: async () =>
      (await options.harness.auth.getCachedAccessToken(XY_CODE_PROVIDER_NAME)) ?? null,
    onUnexpectedError: (error) => log.warn('telemetry property dropped', { error: String(error) }),
  });
  if (options.bootstrap.firstLaunch) {
    options.harness.track('first_launch');
  }
}

export interface InitializeServerTelemetryOptions {
  readonly version: string;
}

export function initializeServerTelemetry(
  options: InitializeServerTelemetryOptions,
): TelemetryClient {
  const bootstrap = createCliTelemetryBootstrap();
  const configPath = resolveConfigPath({ homeDir: bootstrap.homeDir });
  const config = readServerTelemetryConfig(configPath);
  const auth = new XYCodeAuthFacade({
    homeDir: bootstrap.homeDir,
    configPath,
    identity: createXYCodeHostIdentity(options.version),
  });

  const resolution = resolveXYCodeRegionFresh();
  initializeTelemetry({
    homeDir: bootstrap.homeDir,
    deviceId: bootstrap.deviceId,
    enabled: config.telemetry !== false,
    appName: CLI_USER_AGENT_PRODUCT,
    version: options.version,
    uiMode: WEB_UI_MODE,
    model: config.defaultModel,
    region: resolution.region,
    regionSource: resolution.source,
    resolveRegion: () => currentXYCodeRegionResolution(),
    endpoint: () => freshXYCodeProfile().telemetryEndpoint,
    getAccessToken: async () => (await auth.getCachedAccessToken(XY_CODE_PROVIDER_NAME)) ?? null,
    onUnexpectedError: (error) => log.warn('telemetry property dropped', { error: String(error) }),
  });

  return {
    track,
    withContext: withTelemetryContext,
    setContext: setTelemetryContext,
    flush: () => flushTelemetry(),
  };
}

function readServerTelemetryConfig(
  configPath: string,
): Pick<XYCodeConfig, 'telemetry' | 'defaultModel'> {
  try {
    const { config, fileError } = loadRuntimeConfigSafe(configPath);
    if (fileError !== undefined) return {};
    return config;
  } catch {
    return {};
  }
}
