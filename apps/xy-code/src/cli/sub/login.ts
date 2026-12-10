import type { Command } from 'commander';

import { runLoginFlow } from './login-flow';

export function registerLoginCommand(parent: Command): void {
  parent
    .command('login')
    .description('Log in to your DeepSeek account.')
    .action(async () => {
      await runLoginFlow();
    });
}
