import { statSync } from 'node:fs';
import { join } from 'node:path';

import { xyCodeEnvBaseUrl } from './managed-xy-code';
import {
  clearXYCodeRegionCache,
  XY_CODE_REGION_CACHE_FILENAME,
  readXYCodeRegionCache,
  writeXYCodeRegionCache,
  type XYCodeRegionCacheRecord,
} from './region-cache';
import {
  collectLocalRegionSignals,
  detectXYCodeRegionFromLocalSignals,
  type LocalRegionDetection,
  type LocalRegionSignals,
} from './region-local';
import {
  XY_CODE_REGION_MARKER_FILENAME,
  readXYCodeRegionMarker,
  resolveXYCodeRegionFromParts,
  type XYCodeRegion,
  type XYCodeRegionResolution,
} from './region';

export interface XYCodeRegionOAuthRef {
  readonly key: string;
  readonly oauthHost?: string;
}

export type XYCodeRegionAuthSnapshot =
  | { readonly status: 'logged-out' }
  | { readonly status: 'logged-in'; readonly ref: XYCodeRegionOAuthRef };

export type XYCodeRegionAuthRead = XYCodeRegionAuthSnapshot | { readonly status: 'unreadable' };

export type XYCodeRegionCacheAction =
  | { readonly kind: 'none' }
  | { readonly kind: 'write'; readonly region: XYCodeRegion }
  | { readonly kind: 'clear' };

export interface XYCodeRegionDecideInput {
  readonly auth: XYCodeRegionAuthSnapshot;
  readonly env: NodeJS.ProcessEnv;
  readonly marker?: XYCodeRegion;
  readonly cacheRecord?: XYCodeRegionCacheRecord;
  readonly signals: () => LocalRegionSignals;
  readonly readMarker?: boolean;
  readonly allowLocalInference?: boolean;
}

export interface XYCodeRegionDecision {
  readonly resolution: XYCodeRegionResolution;
  readonly cacheAction: XYCodeRegionCacheAction;
}

export function decideXYCodeRegion(input: XYCodeRegionDecideInput): XYCodeRegionDecision {
  const ref = input.auth.status === 'logged-in' ? input.auth.ref : undefined;
  const explicit = resolveXYCodeRegionFromParts({
    env: input.env,
    configuredOAuthHost: ref?.oauthHost,
    configuredOAuthKey: ref?.key,
    marker: input.marker,
  });
  if (explicit.source === 'env') {
    return {
      resolution: explicit,
      cacheAction: input.auth.status === 'logged-in' ? { kind: 'clear' } : { kind: 'none' },
    };
  }
  if (input.auth.status === 'logged-in') {
    return { resolution: explicit, cacheAction: { kind: 'clear' } };
  }
  if (explicit.source === 'marker') {
    return { resolution: explicit, cacheAction: { kind: 'none' } };
  }
  if (
    input.readMarker === false ||
    input.allowLocalInference === false ||
    xyCodeEnvBaseUrl(input.env) !== undefined
  ) {
    return { resolution: explicit, cacheAction: { kind: 'none' } };
  }
  if (input.cacheRecord !== undefined) {
    return {
      resolution: { region: input.cacheRecord.region, source: input.cacheRecord.source },
      cacheAction: { kind: 'none' },
    };
  }
  let detection: LocalRegionDetection;
  try {
    detection = detectXYCodeRegionFromLocalSignals(input.signals());
  } catch {
    return {
      resolution: { region: 'mainland-cn', source: 'fallback' },
      cacheAction: { kind: 'none' },
    };
  }
  if (!detection.confident) {
    return {
      resolution: { region: detection.region, source: 'fallback' },
      cacheAction: { kind: 'none' },
    };
  }
  return {
    resolution: { region: detection.region, source: 'local-signals' },
    cacheAction: { kind: 'write', region: detection.region },
  };
}

export interface CreateXYCodeRegionResolverOptions {
  readonly homeDir: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly readAuth: () => XYCodeRegionAuthRead;
  readonly authFilePath?: string;
  readonly readMarker?: boolean;
  readonly allowLocalInference?: boolean;
  readonly collectSignals?: () => LocalRegionSignals;
}

export interface XYCodeRegionResolver {
  current(): XYCodeRegionResolution;
  refresh(): XYCodeRegionResolution;
}

interface FileRead<T> {
  readonly fingerprint: string;
  readonly value: T;
}

function statFingerprint(path: string): string {
  try {
    const stat = statSync(path);
    return `${String(stat.mtimeMs)}:${String(stat.size)}`;
  } catch {
    return 'absent';
  }
}

function authBasis(auth: XYCodeRegionAuthRead): string {
  if (auth.status !== 'logged-in') return auth.status;
  return JSON.stringify([auth.status, auth.ref.key, auth.ref.oauthHost]);
}

export function createXYCodeRegionResolver(
  options: CreateXYCodeRegionResolverOptions,
): XYCodeRegionResolver {
  const env = options.env ?? process.env;
  const collectSignals = options.collectSignals ?? collectLocalRegionSignals;
  const markerPath = join(options.homeDir, XY_CODE_REGION_MARKER_FILENAME);
  const cachePath = join(options.homeDir, XY_CODE_REGION_CACHE_FILENAME);
  let memo: { readonly basis: string; readonly resolution: XYCodeRegionResolution } | undefined;
  let authRead: FileRead<XYCodeRegionAuthRead> | undefined;
  let markerRead: FileRead<XYCodeRegion | undefined> | undefined;
  let cacheRead: FileRead<XYCodeRegionCacheRecord | undefined> | undefined;

  function readAuth(): XYCodeRegionAuthRead {
    try {
      return options.readAuth();
    } catch {
      return { status: 'unreadable' };
    }
  }

  function current(): XYCodeRegionResolution {
    let auth: XYCodeRegionAuthRead;
    let authFileFingerprint: string | undefined;
    if (options.authFilePath !== undefined) {
      authFileFingerprint = statFingerprint(options.authFilePath);
      if (authRead?.fingerprint === authFileFingerprint) {
        auth = authRead.value;
      } else {
        auth = readAuth();
        authRead = { fingerprint: authFileFingerprint, value: auth };
      }
    } else {
      auth = readAuth();
    }

    let marker: XYCodeRegion | undefined;
    let markerFingerprint = 'off';
    if (options.readMarker !== false) {
      markerFingerprint = statFingerprint(markerPath);
      if (markerRead?.fingerprint === markerFingerprint) {
        marker = markerRead.value;
      } else {
        marker = readXYCodeRegionMarker(options.homeDir);
        markerRead = { fingerprint: markerFingerprint, value: marker };
      }
    }

    if (auth.status === 'unreadable') {
      return resolveXYCodeRegionFromParts({ env, marker });
    }

    let cacheRecord: XYCodeRegionCacheRecord | undefined;
    const cacheFingerprint = statFingerprint(cachePath);
    if (cacheRead?.fingerprint === cacheFingerprint) {
      cacheRecord = cacheRead.value;
    } else {
      cacheRecord = readXYCodeRegionCache(options.homeDir);
      cacheRead = { fingerprint: cacheFingerprint, value: cacheRecord };
    }

    const basis = JSON.stringify([
      authBasis(auth),
      env['XY_CODE_OAUTH_HOST'],
      env['XY_CODE_OAUTH_HOST'],
      env['XY_CODE_BASE_URL'],
      authFileFingerprint,
      markerFingerprint,
      cacheFingerprint,
    ]);
    if (memo?.basis === basis) return memo.resolution;

    const decision = decideXYCodeRegion({
      auth,
      env,
      marker,
      cacheRecord,
      signals: collectSignals,
      readMarker: options.readMarker,
      allowLocalInference: options.allowLocalInference,
    });
    if (decision.cacheAction.kind === 'write') {
      writeXYCodeRegionCache(options.homeDir, decision.cacheAction.region);
    } else if (decision.cacheAction.kind === 'clear') {
      clearXYCodeRegionCache(options.homeDir);
    }
    memo = { basis, resolution: decision.resolution };
    return decision.resolution;
  }

  function refresh(): XYCodeRegionResolution {
    memo = undefined;
    authRead = undefined;
    markerRead = undefined;
    cacheRead = undefined;
    return current();
  }

  return { current, refresh };
}
