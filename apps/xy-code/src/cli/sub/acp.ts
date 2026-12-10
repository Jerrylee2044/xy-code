import type { Command } from 'commander';

import { finalizeHeadlessRun } from '#/cli/headless-exit';
import { signalExitCode } from '#/cli/run-prompt';
import { getVersion } from '#/cli/version';
import { XY_CODE_HOME_ENV, PROMPT_CLEANUP_TIMEOUT_MS } from '#/constant/app';
import { getDataDir } from '#/utils/paths';

import { runLoginFlow } from './login-flow';

const ACP_SHUTDOWN_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;

export function registerAcpCommand(parent: Command): void {
  parent
    .command('acp')
    .description('Run xy-code as an Agent Client Protocol (ACP) server over stdio.')
    .option(
      '--login',
      'Log in to your DeepSeek account, then exit (entry point for ACP terminal-auth).',
      false,
    )
    .action(async (opts: { login?: boolean }) => {
      const rootOptions = parent.opts<{ environment?: string; environmentCwd?: string }>();
      if (rootOptions.environment !== undefined) {
        process.stderr.write(
          `error: Cannot use --environment with 'acp': ACP sessions run in the ACP client's own environment.\n`,
        );
        process.exit(1);
      }
      if (rootOptions.environmentCwd !== undefined) {
        process.stderr.write(
          `error: Cannot use --environment-cwd with 'acp': ACP sessions run in the ACP client's own environment.\n`,
        );
        process.exit(1);
      }
      if (opts.login === true) {
        await runLoginFlow();
        return;
      }
      const sandboxHome = process.env[XY_CODE_HOME_ENV];
      const terminalAuthEnv =
        sandboxHome !== undefined && sandboxHome.length > 0
          ? { [XY_CODE_HOME_ENV]: sandboxHome }
          : undefined;
      const legacyCommand = process.argv[1];
      const shutdown = new AbortController();
      let exitCode = 0;
      const onSignal = (signal: NodeJS.Signals): void => {
        const code = signalExitCode(signal);
        if (shutdown.signal.aborted) process.exit(code);
        exitCode = code;
        process.exitCode = code;
        shutdown.abort();
        setTimeout(() => {
          process.exit(code);
        }, PROMPT_CLEANUP_TIMEOUT_MS).unref();
      };
      for (const signal of ACP_SHUTDOWN_SIGNALS) process.on(signal, onSignal);
      try {
        const { runAcpServer } = await import('@xy-code/acp-server');
        await runAcpServer({
          homeDir: getDataDir(),
          agentInfo: { name: 'XY Code CLI', version: getVersion() },
          ...(terminalAuthEnv ? { terminalAuthEnv } : {}),
          ...(legacyCommand !== undefined && legacyCommand.length > 0
            ? { terminalAuthLegacyCommand: legacyCommand }
            : {}),
          signal: shutdown.signal,
        });
        await finalizeHeadlessRun(process, [process.stdout, process.stderr], () => exitCode);
      } catch (error) {
        process.stderr.write(`acp server: fatal error: ${String(error)}\n`);
        process.exit(1);
      } finally {
        for (const signal of ACP_SHUTDOWN_SIGNALS) process.off(signal, onSignal);
      }
    });
}
