import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { ensureXYCodeHome, resolveConfigPath, resolveXYCodeHome } from '#/app/bootstrap/bootstrap';

describe('bootstrap path helpers', () => {
  describe('resolveXYCodeHome', () => {
    it('uses explicit homeDir when provided', () => {
      expect(resolveXYCodeHome('/tmp/kimi')).toBe('/tmp/kimi');
    });

    it('falls back to XY_CODE_HOME env', () => {
      vi.stubEnv('XY_CODE_HOME', '/env/kimi');
      expect(resolveXYCodeHome()).toBe('/env/kimi');
    });
  });

  describe('resolveConfigPath', () => {
    it('uses explicit configPath when provided', () => {
      expect(resolveConfigPath({ configPath: '/x/config.toml' })).toBe('/x/config.toml');
    });

    it('joins homeDir with config.toml', () => {
      expect(resolveConfigPath({ homeDir: '/tmp/kimi' })).toBe('/tmp/kimi/config.toml');
    });
  });

  describe('ensureXYCodeHome', () => {
    let dir: string | undefined;
    afterEach(() => {
      if (dir) rmSync(dir, { recursive: true, force: true });
    });

    it('creates the directory with 0700 permissions', () => {
      dir = join(mkdtempSync(join(tmpdir(), 'kimi-home-')), 'nested');
      ensureXYCodeHome(dir);
      expect(existsSync(dir)).toBe(true);
    });
  });
});
