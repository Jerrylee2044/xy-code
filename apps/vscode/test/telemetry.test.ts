import { beforeEach, describe, expect, it, vi } from "vitest";

const host = vi.hoisted(() => {
  const state = {
    isTelemetryEnabled: true,
    telemetryListener: undefined as ((enabled: boolean) => void) | undefined,
    deviceIdFirstLaunch: false,
    configTelemetry: undefined as boolean | undefined,
    configModel: "xycode-k2",
    accessToken: "token-1" as string | null,
    staticallyEnabled: true,
  };
  return {
    state,
    createXYCodeDeviceId: vi.fn((_homeDir: string, options?: { onFirstLaunch?: () => void }) => {
      if (state.deviceIdFirstLaunch) options?.onFirstLaunch?.();
      return "device-1";
    }),
    initializeTelemetry: vi.fn(),
    setTelemetryEnabled: vi.fn(),
    shouldEnableTelemetry: vi.fn(() => host.state.staticallyEnabled),
    track: vi.fn(),
    shutdownTelemetry: vi.fn(async () => undefined),
    installCrashHandlers: vi.fn(),
    currentRegion: vi.fn(() => ({ region: "global" as const, source: "login" as const })),
    refreshRegion: vi.fn(() => ({ region: "global" as const, source: "login" as const })),
    createXYCodeRegionResolver: vi.fn(() => ({
      current: host.currentRegion,
      refresh: host.refreshRegion,
    })),
    loadRuntimeConfigSafe: vi.fn(() => ({
      config: {
        telemetry: host.state.configTelemetry,
        defaultModel: host.state.configModel,
        providers: {
          "managed:xy-code": { oauth: { key: "oauth/xy-code-global", oauthHost: "https://auth.xycode.ai" } },
        },
      },
    })),
    resolveConfigPath: vi.fn(() => "/xycode-home/config.toml"),
    resolveXYCodeHome: vi.fn(() => "/xycode-home"),
    getCachedAccessToken: vi.fn(async () => host.state.accessToken),
  };
});

vi.mock("vscode", () => ({
  env: {
    remoteName: undefined,
    get isTelemetryEnabled() {
      return host.state.isTelemetryEnabled;
    },
    onDidChangeTelemetryEnabled: vi.fn((listener: (enabled: boolean) => void) => {
      host.state.telemetryListener = listener;
      return { dispose: vi.fn() };
    }),
  },
}));

vi.mock("@xy-code/telemetry", () => ({
  initializeTelemetry: host.initializeTelemetry,
  setTelemetryEnabled: host.setTelemetryEnabled,
  shouldEnableTelemetry: host.shouldEnableTelemetry,
  shutdownTelemetry: host.shutdownTelemetry,
  track: host.track,
  installCrashHandlers: host.installCrashHandlers,
}));

vi.mock("@xy-code/xy-code-oauth", () => ({
  createXYCodeDeviceId: host.createXYCodeDeviceId,
  XY_CODE_PROVIDER_NAME: "managed:xy-code",
  XY_CODE_REGION_PROFILES: {
    "mainland-cn": { telemetryEndpoint: "https://telemetry-logs.example.com/v1/event" },
    global: { telemetryEndpoint: "https://telemetry-logs.example.net/v1/event" },
  },
  createXYCodeRegionResolver: host.createXYCodeRegionResolver,
}));

vi.mock("@xy-code/xy-code-sdk", () => ({
  XYCodeAuthFacade: class {
    getCachedAccessToken = host.getCachedAccessToken;
  },
  loadRuntimeConfigSafe: host.loadRuntimeConfigSafe,
  resolveConfigPath: host.resolveConfigPath,
  resolveXYCodeHome: host.resolveXYCodeHome,
}));

import {
  activateExtensionTelemetry,
  deactivateExtensionTelemetry,
} from "../src/telemetry";
import { resetExtensionRegionCache } from "../src/utils/region";

function activate() {
  return activateExtensionTelemetry({ version: "1.2.3", log: vi.fn() });
}

function initializeOptions() {
  const call = host.initializeTelemetry.mock.calls[0]?.[0] as Record<string, unknown> | undefined;
  if (call === undefined) throw new Error("initializeTelemetry was not called");
  return call;
}

describe("extension telemetry composition root", () => {
  beforeEach(() => {
    host.state.isTelemetryEnabled = true;
    host.state.telemetryListener = undefined;
    host.state.deviceIdFirstLaunch = false;
    host.state.configTelemetry = undefined;
    host.state.configModel = "xycode-k2";
    host.state.accessToken = "token-1";
    host.state.staticallyEnabled = true;
    vi.clearAllMocks();
    resetExtensionRegionCache();
  });

  it("initializes the shared stack with extension identity and the config gate", async () => {
    activate();

    const options = initializeOptions();
    expect(options).toMatchObject({
      homeDir: "/xycode-home",
      deviceId: "device-1",
      enabled: true,
      initiallyEnabled: true,
      appName: "xy-code-vscode",
      version: "1.2.3",
      uiMode: "vscode",
      model: "xycode-k2",
      region: "global",
      regionSource: "login",
    });
    expect(options["endpoint"]).toBeTypeOf("function");
    expect(options["resolveRegion"]).toBeTypeOf("function");
    expect(options["getAccessToken"]).toBeTypeOf("function");
    await expect((options["getAccessToken"] as () => Promise<string | null>)()).resolves.toBe("token-1");
    expect(host.shouldEnableTelemetry).toHaveBeenCalledWith({ enabled: true });
  });

  it("maps config telemetry=false to the static gate", () => {
    host.state.configTelemetry = false;

    activate();

    expect(initializeOptions()["enabled"]).toBe(false);
    expect(host.shouldEnableTelemetry).toHaveBeenCalledWith({ enabled: false });
  });

  it("resolves the endpoint through the region resolver per flush", () => {
    activate();

    const options = initializeOptions();
    (options["resolveRegion"] as () => unknown)();
    expect(host.currentRegion).toHaveBeenCalled();
    const endpoint = options["endpoint"] as () => string;
    expect(endpoint()).toBe("https://telemetry-logs.example.net/v1/event");
    expect(host.createXYCodeRegionResolver).toHaveBeenCalledWith(
      expect.objectContaining({
        homeDir: "/xycode-home",
        allowLocalInference: true,
        readAuth: expect.any(Function),
      }),
    );
    expect(host.refreshRegion).not.toHaveBeenCalled();
  });

  it("passes the VS Code global switch as the initial intake state", () => {
    host.state.isTelemetryEnabled = false;

    activate();

    expect(initializeOptions()["initiallyEnabled"]).toBe(false);
    expect(host.setTelemetryEnabled).not.toHaveBeenCalled();
  });

  it("follows live changes of the VS Code global switch", () => {
    activate();
    const listener = host.state.telemetryListener;
    if (listener === undefined) throw new Error("no telemetry listener registered");

    listener(false);
    expect(host.setTelemetryEnabled).toHaveBeenLastCalledWith(false);
    listener(true);
    expect(host.setTelemetryEnabled).toHaveBeenLastCalledWith(true);
  });

  it("ignores live changes when the static gates are closed", () => {
    host.state.staticallyEnabled = false;

    activate();
    host.state.telemetryListener?.(true);

    expect(host.setTelemetryEnabled).not.toHaveBeenCalled();
  });

  it("emits first_launch when the device id is minted", () => {
    host.state.deviceIdFirstLaunch = true;

    activate();

    expect(host.track).toHaveBeenCalledWith("first_launch");
  });

  it("does not emit first_launch for an existing device id", () => {
    activate();

    expect(host.track).not.toHaveBeenCalled();
  });

  it("never installs crash handlers in the shared extension host", () => {
    activate();

    expect(host.installCrashHandlers).not.toHaveBeenCalled();
  });

  it("shuts down with a short timeout on deactivate", async () => {
    await deactivateExtensionTelemetry();

    expect(host.shutdownTelemetry).toHaveBeenCalledWith({ timeoutMs: 2000 });
  });
});
