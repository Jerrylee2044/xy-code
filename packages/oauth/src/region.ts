import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { z } from 'zod';

import { DEFAULT_XY_CODE_OAUTH_HOST } from './constants';
import { DEFAULT_XY_CODE_BASE_URL } from './managed-usage';
import {
  xyCodeEnvBaseUrl,
  xyCodeEnvOAuthHost,
  XY_CODE_OAUTH_KEY,
  resolveXYCodeOAuthRef,
} from './managed-xy-code';

export type XYCodeRegion = 'mainland-cn' | 'global';

export const xyCodeRegionSchema = z.enum(['mainland-cn', 'global']);

export interface XYCodeRegionProfile {
  readonly oauthHost: string;
  readonly baseUrl: string;
  readonly cdnBase: string;
  readonly siteBase: string;
  readonly telemetryEndpoint?: string;
  readonly relayOrigin: string;
}

export const XY_CODE_REGION_PROFILES: Record<XYCodeRegion, XYCodeRegionProfile> = {
  'mainland-cn': {
    oauthHost: DEFAULT_XY_CODE_OAUTH_HOST,
    baseUrl: DEFAULT_XY_CODE_BASE_URL,
    cdnBase: 'https://code.xycode.com/xy-code',
    siteBase: 'https://www.xycode.com',
    telemetryEndpoint: 'https://telemetry-logs.xycode.com/v1/event',
    relayOrigin: 'https://code-rc.xycode.com',
  },
  global: {
    oauthHost: 'https://auth.xycode.ai',
    baseUrl: 'https://api.xycode.ai/coding/v1',
    cdnBase: 'https://code.xycode.ai/xy-code',
    siteBase: 'https://www.xycode.ai',
    telemetryEndpoint: 'https://telemetry-logs.xycode.ai/v1/event',
    relayOrigin: 'https://code-rc.xycode.ai',
  },
};

export function xyCodeRegionProfile(region: XYCodeRegion): XYCodeRegionProfile {
  return XY_CODE_REGION_PROFILES[region];
}

export function xyCodeCdnContentUrl(path: string): string {
  return `https://cdn.xycode.com/${path.replace(/^\/+/, '')}`;
}

export function xyCodeRegionLoginHosts(
  region: XYCodeRegion,
  env: NodeJS.ProcessEnv = process.env,
): { readonly oauthHost: string; readonly baseUrl: string } | undefined {
  if (xyCodeEnvOAuthHost(env) !== undefined || xyCodeEnvBaseUrl(env) !== undefined) {
    return undefined;
  }
  const profile = xyCodeRegionProfile(region);
  return { oauthHost: profile.oauthHost, baseUrl: profile.baseUrl };
}

export const XY_CODE_REGION_MARKER_FILENAME = 'region';

export interface ResolveXYCodeRegionOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly configuredOAuthHost?: string;
  readonly configuredOAuthKey?: string;
  readonly homeDir?: string;
  readonly readMarker?: boolean;
}

function normalizeHost(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

function regionForOAuthHost(oauthHost: string): XYCodeRegion | undefined {
  const normalized = normalizeHost(oauthHost);
  for (const region of Object.keys(XY_CODE_REGION_PROFILES) as XYCodeRegion[]) {
    if (normalizeHost(XY_CODE_REGION_PROFILES[region].oauthHost) === normalized) return region;
  }
  return undefined;
}

export function readXYCodeRegionMarker(homeDir: string): XYCodeRegion | undefined {
  let raw: string;
  try {
    raw = readFileSync(join(homeDir, XY_CODE_REGION_MARKER_FILENAME), 'utf-8');
  } catch {
    return undefined;
  }
  const value = raw.trim();
  return value === 'mainland-cn' || value === 'global' ? value : undefined;
}

function defaultHomeDir(env: NodeJS.ProcessEnv): string {
  const override = env['XY_CODE_HOME'];
  if (override !== undefined && override.length > 0) return override;
  return join(homedir(), '.xy-code');
}

export type XYCodeRegionSource =
  | 'env'
  | 'login'
  | 'marker'
  | 'local-signals'
  | 'fallback'
  | 'default';

export interface XYCodeRegionResolution {
  readonly region: XYCodeRegion;
  readonly source: XYCodeRegionSource;
}

export interface ResolveXYCodeRegionParts {
  readonly env?: NodeJS.ProcessEnv;
  readonly configuredOAuthHost?: string;
  readonly configuredOAuthKey?: string;
  readonly marker?: XYCodeRegion;
}

export function resolveXYCodeRegionFromParts(
  parts: ResolveXYCodeRegionParts,
): XYCodeRegionResolution {
  const env = parts.env ?? process.env;
  const envHost = env['XY_CODE_OAUTH_HOST'] ?? env['XY_CODE_OAUTH_HOST'];
  if (envHost !== undefined && envHost.length > 0) {
    return { region: regionForOAuthHost(envHost) ?? 'mainland-cn', source: 'env' };
  }
  const configured = parts.configuredOAuthHost;
  if (configured !== undefined && configured.length > 0) {
    const configuredRegion = regionForOAuthHost(configured);
    if (configuredRegion !== undefined) return { region: configuredRegion, source: 'login' };
  }
  if (parts.configuredOAuthKey === XY_CODE_OAUTH_KEY) {
    return { region: 'mainland-cn', source: 'login' };
  }
  if (parts.marker !== undefined) return { region: parts.marker, source: 'marker' };
  return { region: 'mainland-cn', source: 'default' };
}

export function resolveXYCodeRegionDetailed(
  options: ResolveXYCodeRegionOptions = {},
): XYCodeRegionResolution {
  const env = options.env ?? process.env;
  const marker =
    options.readMarker === false
      ? undefined
      : readXYCodeRegionMarker(options.homeDir ?? defaultHomeDir(env));
  return resolveXYCodeRegionFromParts({
    env,
    configuredOAuthHost: options.configuredOAuthHost,
    configuredOAuthKey: options.configuredOAuthKey,
    marker,
  });
}

export function resolveXYCodeRegion(options: ResolveXYCodeRegionOptions = {}): XYCodeRegion {
  return resolveXYCodeRegionDetailed(options).region;
}

export interface XYCodeRemoteControlAuth {
  readonly region: XYCodeRegion;
  readonly oauthKey: string;
  readonly relayOrigin: string;
}

export function resolveXYCodeRemoteControlAuth(
  options: ResolveXYCodeRegionOptions = {},
): XYCodeRemoteControlAuth {
  const region = resolveXYCodeRegion(options);
  const profile = xyCodeRegionProfile(region);
  const configuredKey = options.configuredOAuthKey;
  const customSlot =
    configuredKey !== undefined &&
    configuredKey !== XY_CODE_OAUTH_KEY &&
    configuredKey !==
      resolveXYCodeOAuthRef({
        oauthHost: XY_CODE_REGION_PROFILES.global.oauthHost,
        baseUrl: XY_CODE_REGION_PROFILES.global.baseUrl,
      }).key;
  const hostPinned =
    options.configuredOAuthHost !== undefined &&
    regionForOAuthHost(options.configuredOAuthHost) !== undefined;
  return {
    region,
    oauthKey:
      configuredKey ??
      resolveXYCodeOAuthRef({
        oauthHost: profile.oauthHost,
        baseUrl: profile.baseUrl,
      }).key,
    relayOrigin:
      customSlot && !hostPinned
        ? XY_CODE_REGION_PROFILES['mainland-cn'].relayOrigin
        : profile.relayOrigin,
  };
}
