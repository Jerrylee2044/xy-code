import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { XYCodeRegion } from './region';

export const XY_CODE_REGION_CACHE_FILENAME = 'region.json';

export interface XYCodeRegionCacheRecord {
  readonly version: 1;
  readonly authState: 'logged-out';
  readonly region: XYCodeRegion;
  readonly source: 'local-signals';
}

function cachePath(homeDir: string): string {
  return join(homeDir, XY_CODE_REGION_CACHE_FILENAME);
}

function parseCache(raw: string): XYCodeRegionCacheRecord | undefined {
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (
      value['version'] === 1 &&
      value['authState'] === 'logged-out' &&
      (value['region'] === 'mainland-cn' || value['region'] === 'global') &&
      value['source'] === 'local-signals'
    ) {
      return {
        version: 1,
        authState: 'logged-out',
        region: value['region'],
        source: 'local-signals',
      };
    }
  } catch {}
  return undefined;
}

export function readXYCodeRegionCache(homeDir: string): XYCodeRegionCacheRecord | undefined {
  let raw: string;
  try {
    raw = readFileSync(cachePath(homeDir), 'utf-8');
  } catch {
    return undefined;
  }
  const cached = parseCache(raw);
  if (cached === undefined) clearXYCodeRegionCache(homeDir);
  return cached;
}

export function writeXYCodeRegionCache(homeDir: string, region: XYCodeRegion): void {
  const record: XYCodeRegionCacheRecord = {
    version: 1,
    authState: 'logged-out',
    region,
    source: 'local-signals',
  };
  try {
    mkdirSync(homeDir, { recursive: true, mode: 0o700 });
    writeFileSync(cachePath(homeDir), `${JSON.stringify(record)}\n`, {
      encoding: 'utf-8',
      mode: 0o600,
    });
  } catch {}
}

export function clearXYCodeRegionCache(homeDir: string): void {
  try {
    unlinkSync(cachePath(homeDir));
  } catch {}
}
