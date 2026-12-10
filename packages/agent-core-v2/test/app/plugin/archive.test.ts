import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { zipArchive } from '@xy-code/testkit/fixtures';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { extractZip } from '#/app/plugin/archive';

describe('plugin archive extraction', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'plugin-archive-test-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('extracts a zip and detects a nested plugin root', async () => {
    const zipPath = join(dir, 'plugin.zip');
    await writeFile(zipPath, zipArchive({
      'plugin/': '',
      'plugin/xy-code.plugin.json': JSON.stringify({ name: 'zip-demo' }),
    }));

    const outDir = join(dir, 'out');
    const detectedRoot = await extractZip(await readFile(zipPath), outDir);

    expect(detectedRoot).toBe(join(outDir, 'plugin'));
    await expect(readFile(join(detectedRoot, 'xy-code.plugin.json'), 'utf8')).resolves.toContain('zip-demo');
  });
});
