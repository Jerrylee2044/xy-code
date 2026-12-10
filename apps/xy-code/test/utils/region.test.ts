import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  currentXYCodeRegion,
  refreshXYCodeRegion,
  regionForBareLogin,
  resetXYCodeRegionCache,
} from '#/utils/region';

let home: string;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'xycode-region-test-'));
  vi.stubEnv('XY_CODE_HOME', home);
  vi.stubEnv('XY_CODE_OAUTH_HOST', undefined);
  vi.stubEnv('XY_CODE_OAUTH_HOST', undefined);
  vi.stubEnv('XY_CODE_REGION_MARKER', undefined);
  resetXYCodeRegionCache();
});

afterEach(() => {
  resetXYCodeRegionCache();
  rmSync(home, { recursive: true, force: true });
});

describe('currentXYCodeRegion', () => {
  it('follows the install-channel marker before the first login', () => {
    writeFileSync(join(home, 'region'), 'global\n');
    expect(refreshXYCodeRegion()).toBe('global');
    expect(currentXYCodeRegion()).toBe('global');
  });

  it('ignores the marker when XY_CODE_REGION_MARKER=off (embedded server)', () => {
    writeFileSync(join(home, 'region'), 'global\n');
    vi.stubEnv('XY_CODE_REGION_MARKER', 'off');
    expect(refreshXYCodeRegion()).toBe('mainland-cn');
  });

  it('still honors a persisted global login when the marker is opted out', () => {
    writeFileSync(join(home, 'region'), 'global\n');
    writeFileSync(
      join(home, 'config.toml'),
      [
        '[providers."managed:xy-code"]',
        'type = "xycode"',
        '',
        '[providers."managed:xy-code".oauth]',
        'storage = "file"',
        'key = "oauth/xy-code-env-0123456789abcdef"',
        'oauthHost = "https://auth.xycode.ai"',
        '',
      ].join('\n'),
    );
    vi.stubEnv('XY_CODE_REGION_MARKER', 'off');
    expect(refreshXYCodeRegion()).toBe('global');
  });
});

describe('regionForBareLogin', () => {
  it('follows the resolved region for a fresh install (no persisted ref)', () => {
    writeFileSync(join(home, 'region'), 'mainland-cn\n');
    expect(regionForBareLogin(undefined)).toBe('mainland-cn');
    writeFileSync(join(home, 'region'), 'global\n');
    resetXYCodeRegionCache();
    expect(regionForBareLogin(undefined)).toBe('global');
  });

  it('re-pins mainland-cn for the default slot', () => {
    expect(regionForBareLogin({ key: 'oauth/xy-code' })).toBe('mainland-cn');
  });

  it('keeps the configured environment for a scoped slot without a persisted host', () => {
    expect(regionForBareLogin({ key: 'oauth/xy-code-env-0123456789abcdef' })).toBeUndefined();
  });

  it('keeps the persisted environment for a global login', () => {
    expect(
      regionForBareLogin({
        key: 'oauth/xy-code-env-0123456789abcdef',
        oauthHost: 'https://auth.xycode.ai',
      }),
    ).toBeUndefined();
  });
});
