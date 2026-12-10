import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { DEFAULT_XY_CODE_OAUTH_HOST } from '#/constants';
import { XY_CODE_OAUTH_KEY } from '#/managed-xy-code';
import { DEFAULT_XY_CODE_BASE_URL } from '#/managed-usage';
import { XY_CODE_REGION_CACHE_FILENAME, type XYCodeRegionCacheRecord } from '#/region-cache';
import { detectXYCodeRegionFromLocalSignals } from '#/region-local';
import {
  createXYCodeRegionResolver,
  decideXYCodeRegion,
  type XYCodeRegionAuthRead,
  type XYCodeRegionAuthSnapshot,
} from '#/region-resolver';
import {
  XY_CODE_REGION_MARKER_FILENAME,
  XY_CODE_REGION_PROFILES,
  xyCodeRegionLoginHosts,
  xyCodeRegionProfile,
  xyCodeRegionSchema,
  resolveXYCodeRegion,
  resolveXYCodeRemoteControlAuth,
} from '#/region';

import { createTempWorkDir, type TempDirHandle } from './helpers';

describe('XY_CODE_REGION_PROFILES', () => {
  it('keeps the mainland-cn profile aligned with the shared defaults', () => {
    expect(XY_CODE_REGION_PROFILES['mainland-cn'].oauthHost).toBe(DEFAULT_XY_CODE_OAUTH_HOST);
    expect(XY_CODE_REGION_PROFILES['mainland-cn'].baseUrl).toBe(DEFAULT_XY_CODE_BASE_URL);
    expect(XY_CODE_REGION_PROFILES['mainland-cn'].relayOrigin).toBe('https://code-rc.xycode.com');
  });

  it('xyCodeRegionProfile returns the requested profile', () => {
    expect(xyCodeRegionProfile('global').oauthHost).toBe('https://auth.xycode.ai');
    expect(xyCodeRegionProfile('global').relayOrigin).toBe('https://code-rc.xycode.ai');
    expect(xyCodeRegionProfile('global').telemetryEndpoint).toBe(
      'https://telemetry-logs.xycode.ai/v1/event',
    );
    expect(xyCodeRegionProfile('mainland-cn').telemetryEndpoint).toBe(
      'https://telemetry-logs.xycode.com/v1/event',
    );
    expect(xyCodeRegionProfile('mainland-cn')).toBe(XY_CODE_REGION_PROFILES['mainland-cn']);
  });
});

describe('resolveXYCodeRegion', () => {
  let workDir: TempDirHandle | undefined;

  afterEach(async () => {
    await workDir?.cleanup();
    workDir = undefined;
  });

  async function markerDir(contents?: string): Promise<string> {
    workDir = await createTempWorkDir();
    if (contents !== undefined) {
      await writeFile(join(workDir.path, XY_CODE_REGION_MARKER_FILENAME), contents, 'utf-8');
    }
    return workDir.path;
  }

  it('detects region from consistent local signals and falls back on ambiguity', () => {
    expect(
      detectXYCodeRegionFromLocalSignals({ timeZone: 'Asia/Shanghai', locale: 'zh-Hans-CN' }),
    ).toEqual({ region: 'mainland-cn', confident: true });
    expect(
      detectXYCodeRegionFromLocalSignals({ timeZone: 'America/New_York', locale: 'en-US' }),
    ).toEqual({ region: 'global', confident: true });
    expect(detectXYCodeRegionFromLocalSignals({ timeZone: 'Asia/Taipei', locale: 'zh-Hant-TW' })).toEqual({
      region: 'global',
      confident: true,
    });
    expect(detectXYCodeRegionFromLocalSignals({ timeZone: 'UTC', locale: 'zh-CN' })).toEqual({
      region: 'mainland-cn',
      confident: true,
    });
    expect(detectXYCodeRegionFromLocalSignals({})).toEqual({
      region: 'mainland-cn',
      confident: false,
    });
    expect(
      detectXYCodeRegionFromLocalSignals({ timeZone: 'Asia/Shanghai', locale: 'en-US' }),
    ).toEqual({ region: 'mainland-cn', confident: false });
  });

  it('resolves a known env oauth host, XY_CODE_OAUTH_HOST first', () => {
    expect(resolveXYCodeRegion({ env: { XY_CODE_OAUTH_HOST: 'https://auth.xycode.ai' } })).toBe(
      'global',
    );
    expect(resolveXYCodeRegion({ env: { XY_CODE_OAUTH_HOST: 'https://auth.xycode.ai' } })).toBe(
      'global',
    );
    expect(
      resolveXYCodeRegion({
        env: {
          XY_CODE_OAUTH_HOST: 'https://auth.xycode.com',
        },
      }),
    ).toBe('mainland-cn');
  });

  it('treats an unknown env host as a custom environment and falls back to cn', async () => {
    expect(
      resolveXYCodeRegion({
        env: { XY_CODE_OAUTH_HOST: 'https://auth.internal.example.com' },
        configuredOAuthHost: 'https://auth.xycode.ai',
        homeDir: await markerDir('global\n'),
      }),
    ).toBe('mainland-cn');
  });

  it('resolves the persisted login host, tolerating trailing slashes', () => {
    expect(resolveXYCodeRegion({ env: {}, configuredOAuthHost: 'https://auth.xycode.ai/' })).toBe(
      'global',
    );
    expect(resolveXYCodeRegion({ env: {}, configuredOAuthHost: 'https://auth.xycode.com' })).toBe('mainland-cn');
  });

  it('ignores an unrecognized persisted host and continues down the chain', async () => {
    expect(
      resolveXYCodeRegion({
        env: {},
        configuredOAuthHost: 'https://auth.legacy.example.com',
        homeDir: await markerDir('global'),
      }),
    ).toBe('global');
  });

  it('reads the install-channel marker when nothing else decides', async () => {
    expect(resolveXYCodeRegion({ env: {}, homeDir: await markerDir('global\n') })).toBe('global');
    expect(resolveXYCodeRegion({ env: {}, homeDir: await markerDir('  mainland-cn  ') })).toBe('mainland-cn');
  });

  it('reconciles auth state, persistent cache, and transient fallback', async () => {
    const loggedOut: XYCodeRegionAuthSnapshot = { status: 'logged-out' };
    const loggedInGlobal: XYCodeRegionAuthSnapshot = {
      status: 'logged-in',
      ref: { key: 'global', oauthHost: 'https://auth.xycode.ai' },
    };
    const noSignals = () => ({});
    const nySignals = () => ({ timeZone: 'America/New_York', locale: 'en-US' });
    const globalCacheRecord: XYCodeRegionCacheRecord = {
      version: 1,
      authState: 'logged-out',
      region: 'global',
      source: 'local-signals',
    };

    expect(decideXYCodeRegion({ auth: loggedOut, env: {}, signals: noSignals })).toEqual({
      resolution: { region: 'mainland-cn', source: 'fallback' },
      cacheAction: { kind: 'none' },
    });
    expect(decideXYCodeRegion({ auth: loggedInGlobal, env: {}, signals: noSignals })).toEqual({
      resolution: { region: 'global', source: 'login' },
      cacheAction: { kind: 'clear' },
    });
    expect(
      decideXYCodeRegion({ auth: loggedOut, env: {}, marker: 'global', signals: noSignals }),
    ).toEqual({
      resolution: { region: 'global', source: 'marker' },
      cacheAction: { kind: 'none' },
    });
    expect(
      decideXYCodeRegion({
        auth: loggedOut,
        env: {},
        cacheRecord: globalCacheRecord,
        signals: noSignals,
      }),
    ).toEqual({
      resolution: { region: 'global', source: 'local-signals' },
      cacheAction: { kind: 'none' },
    });
    expect(decideXYCodeRegion({ auth: loggedOut, env: {}, signals: nySignals })).toEqual({
      resolution: { region: 'global', source: 'local-signals' },
      cacheAction: { kind: 'write', region: 'global' },
    });
    expect(
      decideXYCodeRegion({
        auth: loggedInGlobal,
        env: { XY_CODE_OAUTH_HOST: 'https://auth.xycode.com' },
        signals: noSignals,
      }),
    ).toEqual({
      resolution: { region: 'mainland-cn', source: 'env' },
      cacheAction: { kind: 'clear' },
    });

    const dir = await markerDir();
    let auth: XYCodeRegionAuthRead = { status: 'unreadable' };
    let signals: { readonly timeZone?: string; readonly locale?: string } = {
      timeZone: 'America/New_York',
      locale: 'en-US',
    };
    let collections = 0;
    const collectSignals = () => {
      collections += 1;
      return signals;
    };
    const resolver = createXYCodeRegionResolver({
      env: {},
      homeDir: dir,
      readAuth: () => auth,
      collectSignals,
    });
    const markerFile = join(dir, XY_CODE_REGION_MARKER_FILENAME);
    const cacheFile = join(dir, XY_CODE_REGION_CACHE_FILENAME);

    expect(resolver.current()).toEqual({ region: 'mainland-cn', source: 'default' });
    expect(collections).toBe(0);
    await expect(readFile(cacheFile, 'utf-8')).rejects.toThrow();

    await writeFile(markerFile, 'global\n', 'utf-8');
    expect(resolver.current()).toEqual({ region: 'global', source: 'marker' });
    expect(collections).toBe(0);

    await writeFile(markerFile, 'apac', 'utf-8');
    expect(resolver.current()).toEqual({ region: 'mainland-cn', source: 'default' });

    auth = { status: 'logged-out' };
    expect(resolver.current()).toEqual({ region: 'global', source: 'local-signals' });
    expect(collections).toBe(1);
    expect(JSON.parse(await readFile(cacheFile, 'utf-8'))).toMatchObject({
      authState: 'logged-out',
      region: 'global',
      source: 'local-signals',
    });

    signals = { timeZone: 'Asia/Shanghai', locale: 'zh-Hans-CN' };
    expect(resolver.current()).toEqual({ region: 'global', source: 'local-signals' });
    expect(collections).toBe(1);

    await writeFile(markerFile, 'global\n', 'utf-8');
    expect(resolver.current()).toEqual({ region: 'global', source: 'marker' });
    expect(collections).toBe(1);

    await writeFile(markerFile, 'apac', 'utf-8');
    expect(resolver.current()).toEqual({ region: 'global', source: 'local-signals' });
    expect(collections).toBe(1);

    auth = loggedInGlobal;
    expect(resolver.current()).toEqual({ region: 'global', source: 'login' });
    await expect(readFile(cacheFile, 'utf-8')).rejects.toThrow();

    auth = { status: 'logged-in', ref: { key: XY_CODE_OAUTH_KEY } };
    expect(resolver.current()).toEqual({ region: 'mainland-cn', source: 'login' });

    auth = { status: 'logged-out' };
    signals = {};
    expect(resolver.current()).toEqual({ region: 'mainland-cn', source: 'fallback' });
    expect(collections).toBe(2);
    await expect(readFile(cacheFile, 'utf-8')).rejects.toThrow();

    signals = { timeZone: 'America/New_York', locale: 'en-US' };
    expect(resolver.current()).toEqual({ region: 'mainland-cn', source: 'fallback' });
    expect(collections).toBe(2);

    expect(resolver.refresh()).toEqual({ region: 'global', source: 'local-signals' });
    expect(collections).toBe(3);

    await writeFile(cacheFile, '{', 'utf-8');
    expect(resolver.current()).toEqual({ region: 'global', source: 'local-signals' });
    expect(collections).toBe(4);
    expect(JSON.parse(await readFile(cacheFile, 'utf-8'))).toMatchObject({ region: 'global' });

    expect(resolver.current()).toEqual({ region: 'global', source: 'local-signals' });
    expect(collections).toBe(4);

    const noInference = createXYCodeRegionResolver({
      env: {},
      homeDir: dir,
      readAuth: () => auth,
      allowLocalInference: false,
      collectSignals,
    });
    expect(noInference.current()).toEqual({ region: 'mainland-cn', source: 'default' });
    expect(collections).toBe(4);

    const noMarker = createXYCodeRegionResolver({
      env: {},
      homeDir: dir,
      readAuth: () => auth,
      readMarker: false,
      collectSignals,
    });
    expect(noMarker.current()).toEqual({ region: 'mainland-cn', source: 'default' });
    expect(collections).toBe(4);

    const baseUrlEnv = createXYCodeRegionResolver({
      env: { XY_CODE_BASE_URL: 'https://api.example.com/coding/v1' },
      homeDir: dir,
      readAuth: () => auth,
      collectSignals,
    });
    expect(baseUrlEnv.current()).toEqual({ region: 'mainland-cn', source: 'default' });
    expect(collections).toBe(4);

    const envPinned = createXYCodeRegionResolver({
      env: { XY_CODE_OAUTH_HOST: 'https://auth.xycode.ai' },
      homeDir: dir,
      readAuth: () => auth,
    });
    expect(envPinned.current()).toEqual({ region: 'global', source: 'env' });
  });

  it('skips the marker entirely when readMarker is false', async () => {
    expect(
      resolveXYCodeRegion({ env: {}, homeDir: await markerDir('global'), readMarker: false }),
    ).toBe('mainland-cn');
  });

  it('honors XY_CODE_HOME when homeDir is not passed explicitly', async () => {
    const dir = await markerDir('global');
    expect(resolveXYCodeRegion({ env: { XY_CODE_HOME: dir } })).toBe('global');
  });

  it('env beats persisted login beats marker', async () => {
    const dir = await markerDir('global');
    expect(
      resolveXYCodeRegion({
        env: { XY_CODE_OAUTH_HOST: 'https://auth.xycode.com' },
        configuredOAuthHost: 'https://auth.xycode.ai',
        homeDir: dir,
      }),
    ).toBe('mainland-cn');
    expect(
      resolveXYCodeRegion({
        env: {},
        configuredOAuthHost: 'https://auth.xycode.ai',
        homeDir: dir,
      }),
    ).toBe('global');
  });

  it('treats the persisted default-slot key as explicit mainland-cn, beating the marker', async () => {
    const dir = await markerDir('global');
    expect(
      resolveXYCodeRegion({ env: {}, configuredOAuthKey: XY_CODE_OAUTH_KEY, homeDir: dir }),
    ).toBe('mainland-cn');
  });

  it('still follows the marker when no key or host is persisted', async () => {
    expect(resolveXYCodeRegion({ env: {}, homeDir: await markerDir('global') })).toBe('global');
  });

  it('lets an unknown scoped key fall through to the marker', async () => {
    const dir = await markerDir('global');
    const key = 'oauth/xy-code-env-0123456789abcdef';
    expect(
      resolveXYCodeRegion({
        env: {},
        configuredOAuthKey: key,
        homeDir: dir,
      }),
    ).toBe('global');
    expect(resolveXYCodeRemoteControlAuth({ env: {}, configuredOAuthKey: key, homeDir: dir })).toEqual({
      region: 'global',
      oauthKey: key,
      relayOrigin: 'https://code-rc.xycode.com',
    });
  });

  it('resolves a recognized persisted host before consulting the key', () => {
    expect(
      resolveXYCodeRegion({
        env: {},
        configuredOAuthHost: 'https://auth.xycode.ai',
        configuredOAuthKey: XY_CODE_OAUTH_KEY,
      }),
    ).toBe('global');
    expect(
      resolveXYCodeRemoteControlAuth({
        env: {},
        configuredOAuthHost: 'https://auth.xycode.ai',
        configuredOAuthKey: 'oauth/xy-code-env-0123456789abcdef',
      }).relayOrigin,
    ).toBe('https://code-rc.xycode.ai');
  });
});

describe('xyCodeRegionLoginHosts', () => {
  it('returns both profile hosts, mainland-cn included (explicit beats stale config)', () => {
    expect(xyCodeRegionLoginHosts('mainland-cn', {})).toEqual({
      oauthHost: 'https://auth.xycode.com',
      baseUrl: 'https://api.xycode.com/coding/v1',
    });
    expect(xyCodeRegionLoginHosts('global', {})).toEqual({
      oauthHost: 'https://auth.xycode.ai',
      baseUrl: 'https://api.xycode.ai/coding/v1',
    });
  });

  it('yields to env overrides', () => {
    expect(xyCodeRegionLoginHosts('global', { XY_CODE_OAUTH_HOST: 'https://auth.x.com' })).toBe(
      undefined,
    );
    expect(xyCodeRegionLoginHosts('global', { XY_CODE_OAUTH_HOST: 'https://auth.x.com' })).toBe(
      undefined,
    );
    expect(
      xyCodeRegionLoginHosts('global', { XY_CODE_BASE_URL: 'https://api.x.com/coding/v1' }),
    ).toBe(undefined);
  });
});

describe('xyCodeRegionSchema', () => {
  it('parses valid regions and rejects others', () => {
    expect(xyCodeRegionSchema.parse('mainland-cn')).toBe('mainland-cn');
    expect(xyCodeRegionSchema.parse('global')).toBe('global');
    expect(xyCodeRegionSchema.safeParse('apac').success).toBe(false);
  });
});
