import { createServerLogger, startServer, type RunningServer } from '@xy-code/kap-server';
import type { XYCodeConfig, McpServerEntry } from '@xy-code/testkit/fixtures';
import type { FakeModelOptions, FakeProviderType } from '@xy-code/testkit/model';
import { kapFixtures, type KapFixtureDefinitions, type KapFixtures } from '@xy-code/testkit/vitest';

export type ScenarioFixtures = KapFixtures<RunningServer>;

export interface ScenarioOptions {
  readonly serverVersion?: string;
  readonly provider?: FakeProviderType;
  readonly config?: XYCodeConfig;
  readonly modelOptions?: FakeModelOptions;
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly mcpServers?: Readonly<Record<string, McpServerEntry>>;
}

export function scenarioFixtures(options: ScenarioOptions = {}): KapFixtureDefinitions<RunningServer> {
  return kapFixtures({
    startServer,
    createServerLogger,
    modelOptions: options.modelOptions,
    serverOptions: { serverVersion: options.serverVersion },
    provider: { type: options.provider },
    config: { defaultPermissionMode: 'yolo', ...options.config },
    env: options.env,
    mcpServers: options.mcpServers,
    verifyInvariants: true,
  });
}
