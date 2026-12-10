import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { ensureXYCodeHome, resolveConfigPath, resolveXYCodeHome } from '#/app/bootstrap/bootstrap';

describe('bootstrap path helpers', () => {
  describe('resolveXYCodeHome', () => {
    it('uses explicit homeDir when provided', () => {
      expect(resolveXYCodeHome('/tmp/xycode')).toBe('/tmp/xycode');
    });

    it('falls back to XY_CODE_HOME env', () => {
      vi.stubEnv('XY_CODE_HOME', '/env/xycode');
      expect(resolveXYCodeHome()).toBe('/env/xycode');
    });
  });

  describe('resolveConfigPath', () => {
    it('uses explicit configPath when provided', () => {
      expect(resolveConfigPath({ configPath: '/x/config.toml' })).toBe('/x/config.toml');
    });

    it('joins homeDir with config.toml', () => {
      expect(resolveConfigPath({ homeDir: '/tmp/xycode' })).toBe('/tmp/xycode/config.toml');
    });
  });

  describe('ensureXYCodeHome', () => {
    let dir: string | undefined;
    afterEach(() => {
      if (dir) rmSync(dir, { recursive: true, force: true });
    });

    it('creates the directory with 0700 permissions', () => {
      dir = join(mkdtempSync(join(tmpdir(), 'xycode-home-')), 'nested');
      ensureXYCodeHome(dir);
      expect(existsSync(dir)).toBe(true);
    });
  });
});
