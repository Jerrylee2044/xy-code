import * as vscode from "vscode";

import {
  createXYCodeDeviceId,
  XY_CODE_PROVIDER_NAME,
  XY_CODE_REGION_PROFILES,
} from "@xy-code/xy-code-oauth";
import {
  XYCodeAuthFacade,
  loadRuntimeConfigSafe,
  resolveConfigPath,
  resolveXYCodeHome,
  type XYCodeConfig,
} from "@xy-code/xy-code-sdk";
import {
  initializeTelemetry,
  setTelemetryEnabled,
  shouldEnableTelemetry,
  shutdownTelemetry,
  track,
} from "@xy-code/telemetry";

import { resolveExtensionRegion } from "./utils/region";

const SHUTDOWN_TIMEOUT_MS = 2000;

export interface ExtensionTelemetryOptions {
  readonly version: string;
  readonly log: (message: string) => void;
}

export function activateExtensionTelemetry(options: ExtensionTelemetryOptions): vscode.Disposable {
  const homeDir = resolveXYCodeHome();
  let firstLaunch = false;
  const deviceId = createXYCodeDeviceId(homeDir, {
    onFirstLaunch: () => {
      firstLaunch = true;
    },
  });
  const configPath = resolveConfigPath({ homeDir });
  const config = readTelemetryConfig(configPath);
  const auth = new XYCodeAuthFacade({ homeDir, configPath });
  const resolveRegion = () => resolveExtensionRegion({ homeDir });
  const resolution = resolveRegion();

  initializeTelemetry({
    homeDir,
    deviceId,
    enabled: config.telemetry !== false,
    initiallyEnabled: vscode.env.isTelemetryEnabled,
    appName: "xy-code-vscode",
    version: options.version,
    uiMode: "vscode",
    model: config.defaultModel,
    region: resolution.region,
    regionSource: resolution.source,
    resolveRegion,
    endpoint: () => XY_CODE_REGION_PROFILES[resolveRegion().region].telemetryEndpoint,
    getAccessToken: async () => (await auth.getCachedAccessToken(XY_CODE_PROVIDER_NAME)) ?? null,
    onUnexpectedError: (error) => options.log(`Telemetry dropped a property: ${error.message}`),
  });

  const staticallyEnabled = shouldEnableTelemetry({ enabled: config.telemetry !== false });
  if (firstLaunch) track("first_launch");

  return vscode.env.onDidChangeTelemetryEnabled((enabled) => {
    if (staticallyEnabled) setTelemetryEnabled(enabled);
  });
}

export async function deactivateExtensionTelemetry(): Promise<void> {
  await shutdownTelemetry({ timeoutMs: SHUTDOWN_TIMEOUT_MS });
}

function readTelemetryConfig(
  configPath: string,
): Pick<XYCodeConfig, "telemetry" | "defaultModel"> {
  try {
    const { config, fileError } = loadRuntimeConfigSafe(configPath);
    if (fileError !== undefined) return {};
    return config;
  } catch {
    return {};
  }
}
