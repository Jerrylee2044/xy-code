import {
  flushTelemetry,
  setTelemetryContext,
  shutdownTelemetry,
  track,
  withTelemetryContext,
} from '@xy-code/telemetry';
import { createXYCodeHarness, type XYCodeHarness, type TelemetryClient } from '@xy-code/xy-code-sdk';

import { CLI_CLIENT_KIND, CLI_SHUTDOWN_TIMEOUT_MS, CLI_UI_MODE } from '#/constant/app';
import { createCliTelemetryBootstrap, initializeCliTelemetry } from '#/cli/telemetry';
import { createXYCodeHostIdentity } from '#/cli/host-identity';

interface WritableLike {
  write(chunk: string): boolean;
}

export interface CliProcessDeps {
  readonly cwd: () => string;
  readonly stdout: WritableLike;
  readonly stderr: WritableLike;
  readonly exit: (code: number) => never;
}

export function cliProcessDeps(overrides: Partial<CliProcessDeps>): CliProcessDeps {
  return {
    cwd: overrides.cwd ?? (() => process.cwd()),
    stdout: overrides.stdout ?? process.stdout,
    stderr: overrides.stderr ?? process.stderr,
    exit: overrides.exit ?? ((code: number) => process.exit(code)),
  };
}

export interface CliCommandHarness {
  readonly identity: ReturnType<typeof createXYCodeHostIdentity>;
  readonly getHarness: () => XYCodeHarness;
  readonly withTelemetry: <T>(run: () => Promise<T>) => Promise<T>;
  readonly close: () => Promise<void>;
}

export function createCliCommandHarness(): CliCommandHarness {
  let harness: XYCodeHarness | undefined;
  let telemetryBootstrap: ReturnType<typeof createCliTelemetryBootstrap> | undefined;
  let telemetryInitialized = false;
  let telemetryShutdown = false;
  const identity = createXYCodeHostIdentity();
  const telemetryClient: TelemetryClient = {
    track,
    withContext: withTelemetryContext,
    setContext: setTelemetryContext,
    flush: () => flushTelemetry(),
  };
  const getTelemetryBootstrap = (): ReturnType<typeof createCliTelemetryBootstrap> => {
    telemetryBootstrap ??= createCliTelemetryBootstrap();
    return telemetryBootstrap;
  };
  const getHarness = (): XYCodeHarness => {
    const currentTelemetryBootstrap = getTelemetryBootstrap();
    harness ??= createXYCodeHarness({
      homeDir: currentTelemetryBootstrap.homeDir,
      identity,
      clientKind: CLI_CLIENT_KIND,
      telemetry: telemetryClient,
    });
    return harness;
  };
  const initializeTelemetry = async (): Promise<void> => {
    if (telemetryInitialized) return;
    const currentTelemetryBootstrap = getTelemetryBootstrap();
    const currentHarness = getHarness();
    await currentHarness.ensureConfigFile();
    const config = await currentHarness.getConfig();
    initializeCliTelemetry({
      harness: currentHarness,
      bootstrap: currentTelemetryBootstrap,
      config,
      version: identity.version,
      uiMode: CLI_UI_MODE,
    });
    telemetryInitialized = true;
  };
  const shutdownCommandTelemetry = async (): Promise<void> => {
    if (!telemetryInitialized || telemetryShutdown) return;
    telemetryShutdown = true;
    await shutdownTelemetry({ timeoutMs: CLI_SHUTDOWN_TIMEOUT_MS });
  };
  return {
    identity,
    getHarness,
    withTelemetry: async (run) => {
      await initializeTelemetry();
      try {
        return await run();
      } finally {
        await shutdownCommandTelemetry();
      }
    },
    close: async () => {
      await harness?.close();
    },
  };
}
