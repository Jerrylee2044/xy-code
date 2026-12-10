import {
  loadRuntimeConfigSafe,
  resolveConfigPath,
  resolveXYCodeHome,
} from '@xy-code/xy-code-sdk/lite';
import {
  createXYCodeRegionResolver,
  XY_CODE_OAUTH_KEY,
  XY_CODE_REGION_PROFILES,
  resolveXYCodeRuntimeAuth,
  type XYCodeRegion,
  type ManagedXYCodeRuntimeAuth,
  type XYCodeRegionAuthRead,
  type XYCodeRegionProfile,
  type XYCodeRegionResolution,
  type XYCodeRegionResolver,
} from '@xy-code/xy-code-oauth';

const MANAGED_XY_CODE_PROVIDER_KEY = 'managed:xy-code';

export const XY_CODE_GLOBAL_PLATFORM_VALUE = 'xy-code-global';

export interface PersistedXYCodeOAuthRef {
  readonly key: string;
  readonly oauthHost?: string;
}

export function persistedXYCodeOAuthRef(): PersistedXYCodeOAuthRef | undefined {
  const result = loadRuntimeConfigSafe(resolveConfigPath({}));
  const oauth = result.config.providers?.[MANAGED_XY_CODE_PROVIDER_KEY]?.oauth;
  if (oauth === undefined) return undefined;
  return { key: oauth.key, oauthHost: oauth.oauthHost };
}

export function currentXYCodeManagedRuntimeAuth(): ManagedXYCodeRuntimeAuth {
  const config = loadRuntimeConfigSafe(resolveConfigPath({})).config;
  const provider = config.providers?.[MANAGED_XY_CODE_PROVIDER_KEY];
  return resolveXYCodeRuntimeAuth({
    configuredBaseUrl: provider?.baseUrl,
    configuredOAuthRef: provider?.oauth,
  });
}

function readAuth(): XYCodeRegionAuthRead {
  try {
    const result = loadRuntimeConfigSafe(resolveConfigPath({}));
    if (result.fileError !== undefined) return { status: 'unreadable' };
    const ref = result.config.providers?.[MANAGED_XY_CODE_PROVIDER_KEY]?.oauth;
    return ref === undefined ? { status: 'logged-out' } : { status: 'logged-in', ref };
  } catch {
    return { status: 'unreadable' };
  }
}

let resolver: XYCodeRegionResolver | undefined;

function regionResolver(): XYCodeRegionResolver {
  resolver ??= createXYCodeRegionResolver({
    homeDir: resolveXYCodeHome(),
    readAuth,
    authFilePath: resolveConfigPath({}),
    readMarker: process.env['XY_CODE_REGION_MARKER'] !== 'off',
  });
  return resolver;
}

export function regionForBareLogin(ref: PersistedXYCodeOAuthRef | undefined): XYCodeRegion | undefined {
  if (ref === undefined) return currentXYCodeRegion();
  return ref.key === XY_CODE_OAUTH_KEY ? 'mainland-cn' : undefined;
}

export function currentXYCodeRegionResolution(): XYCodeRegionResolution {
  return regionResolver().current();
}

export function resolveXYCodeRegionFresh(): XYCodeRegionResolution {
  return regionResolver().refresh();
}

export function currentXYCodeRegion(): XYCodeRegion {
  return currentXYCodeRegionResolution().region;
}

export function currentXYCodeProfile(): XYCodeRegionProfile {
  return XY_CODE_REGION_PROFILES[currentXYCodeRegion()];
}

export function freshXYCodeProfile(): XYCodeRegionProfile {
  return XY_CODE_REGION_PROFILES[resolveXYCodeRegionFresh().region];
}

export function refreshXYCodeRegion(): XYCodeRegion {
  return resolveXYCodeRegionFresh().region;
}

export function resetXYCodeRegionCache(): void {
  resolver = undefined;
}
