import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createXYCodeHarness } from '@xy-code/xy-code-sdk';

import { smokeIdentityFromEnv } from './runtime-smoke-helpers';

async function main(): Promise<void> {
  const homeDir = await mkdtemp(join(tmpdir(), 'xy-code-harness-config-home-'));
  const harness = createXYCodeHarness({ homeDir, identity: smokeIdentityFromEnv() });

  const initial = await harness.getConfig();
  if (Object.keys(initial.providers).length > 0) {
    throw new Error('expected empty providers for a fresh config home');
  }

  await harness.setConfig({
    defaultModel: 'xy-code/xycode-for-coding',
    thinking: { enabled: true },
    defaultPermissionMode: 'manual',
    defaultPlanMode: false,
    providers: {
      'managed:xy-code': {
        type: 'xycode',
        baseUrl: 'https://api.xycode.com/coding/v1',
        apiKey: '',
        oauth: { storage: 'file', key: 'oauth/xy-code' },
      },
    },
    models: {
      'xy-code/xycode-for-coding': {
        provider: 'managed:xy-code',
        model: 'xycode-for-coding',
        maxContextSize: 262144,
        capabilities: ['image_in', 'thinking', 'video_in'],
        displayName: 'XYCode for Coding',
      },
    },
    loopControl: {
      maxAttemptsPerStep: 3,
      maxRalphIterations: 0,
      reservedContextSize: 50000,
      compactionTriggerRatio: 0.85,
    },
    services: {
      moonshotSearch: {
        baseUrl: 'https://api.xycode.com/coding/v1/search',
        apiKey: '',
        oauth: { storage: 'file', key: 'oauth/xy-code' },
      },
      moonshotFetch: {
        baseUrl: 'https://api.xycode.com/coding/v1/fetch',
        apiKey: '',
        oauth: { storage: 'file', key: 'oauth/xy-code' },
      },
    },
  });

  const configPath = join(homeDir, 'config.toml');
  const text = await readFile(configPath, 'utf-8');
  for (const expected of [
    'default_model = "xy-code/xycode-for-coding"',
    'default_permission_mode = "manual"',
    '[providers."managed:xy-code"]',
    '[providers."managed:xy-code".oauth]',
    '[models."xy-code/xycode-for-coding"]',
    '[services.moonshot_search]',
  ]) {
    if (!text.includes(expected)) {
      throw new Error(`missing ${expected} in written config`);
    }
  }

  const reloaded = await harness.getConfig({ reload: true });
  if (reloaded.defaultModel !== 'xy-code/xycode-for-coding') {
    throw new Error('reloaded config did not preserve defaultModel');
  }
  if (reloaded.providers['managed:xy-code']?.oauth?.key !== 'oauth/xy-code') {
    throw new Error('reloaded config did not preserve provider oauth');
  }

  process.stdout.write(`config: ${configPath}\n`);
  process.stdout.write('ok\n');
}

try {
  await main();
} catch (error: unknown) {
  console.error(error);
  process.exitCode = 1;
}
