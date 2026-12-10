import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { arch, hostname, release, type } from 'node:os';
import { join } from 'node:path';

import type { DeviceHeaders } from './types';

export interface XYCodeHostIdentity {
  readonly productName: string;
  readonly version: string;
  readonly platform: string;
  readonly userAgentSuffix?: string | undefined;
}

export interface XYCodeIdentityOptions extends XYCodeHostIdentity {
  readonly homeDir: string;
}

export interface CreateXYCodeDeviceIdOptions {
  readonly onFirstLaunch?: ((id: string) => void) | undefined;
}

export function readXYCodeDeviceId(homeDir: string): string | null {
  const deviceIdPath = join(homeDir, 'device_id');
  if (!existsSync(deviceIdPath)) return null;
  try {
    const text = readFileSync(deviceIdPath, 'utf-8').trim();
    return text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

export function createXYCodeDeviceId(
  homeDir: string,
  options: CreateXYCodeDeviceIdOptions = {},
): string {
  const existing = readXYCodeDeviceId(homeDir);
  if (existing !== null) return existing;

  const id = randomUUID();
  try {
    mkdirSync(homeDir, { recursive: true, mode: 0o700 });
    writeFileSync(join(homeDir, 'device_id'), id, { encoding: 'utf-8', mode: 0o600 });
  } catch {}
  if (options.onFirstLaunch !== undefined) {
    try {
      options.onFirstLaunch(id);
    } catch {}
  }
  return id;
}

export function createXYCodeDeviceHeaders(options: {
  readonly homeDir: string;
  readonly version: string;
  readonly platform: string;
}): DeviceHeaders {
  return {
    'X-Msh-Platform': requiredAsciiHeader(options.platform, 'XYCode identity platform'),
    'X-Msh-Version': requiredAsciiHeader(options.version, 'XYCode identity version'),
    'X-Msh-Device-Name': asciiHeader(hostname()),
    'X-Msh-Device-Model': asciiHeader(deviceModel()),
    'X-Msh-Os-Version': asciiHeader(release()),
    'X-Msh-Device-Id': createXYCodeDeviceId(options.homeDir),
  };
}

export function createXYCodeUserAgent(options: {
  readonly productName: string;
  readonly version: string;
  readonly userAgentSuffix?: string | undefined;
}): string {
  const product = requiredAsciiHeader(options.productName, 'XYCode identity product');
  const version = requiredAsciiHeader(options.version, 'XYCode identity version');
  const suffix =
    options.userAgentSuffix === undefined ? undefined : asciiHeader(options.userAgentSuffix, '');
  return suffix === undefined || suffix.length === 0
    ? `${product}/${version}`
    : `${product}/${version} (${suffix})`;
}

export function replaceUserAgentProduct(userAgent: string, product: string): string {
  const cleaned = requiredAsciiHeader(product, 'XYCode identity product');
  const separator = userAgent.indexOf('/');
  return separator < 0 ? cleaned : `${cleaned}${userAgent.slice(separator)}`;
}

export function createXYCodeDefaultHeaders(options: XYCodeIdentityOptions): Record<string, string> {
  return {
    'User-Agent': createXYCodeUserAgent(options),
    ...createXYCodeDeviceHeaders({
      homeDir: options.homeDir,
      version: options.version,
      platform: options.platform,
    }),
  };
}

export const XY_CODE_CUSTOM_HEADERS_ENV = 'XY_CODE_CUSTOM_HEADERS';

export function parseXYCodeCustomHeaders(
  env: NodeJS.ProcessEnv = process.env,
): Record<string, string> {
  const raw = env[XY_CODE_CUSTOM_HEADERS_ENV]?.trim();
  if (raw === undefined || raw.length === 0) return {};
  const headers: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const name = line.slice(0, colon).trim();
    if (name.length === 0) continue;
    headers[name] = line.slice(colon + 1).trim();
  }
  return headers;
}

export function assertXYCodeHostIdentity(identity: XYCodeHostIdentity | undefined): XYCodeHostIdentity {
  if (identity === undefined) {
    throw new Error('XYCode host identity is required. Pass the host product name and version.');
  }
  requiredAsciiHeader(identity.productName, 'XYCode identity product');
  requiredAsciiHeader(identity.version, 'XYCode identity version');
  return identity;
}

function deviceModel(): string {
  const os = type();
  const version = release();
  const osArch = arch();
  if (os === 'Darwin') return `macOS ${macOsProductVersion() ?? version} ${osArch}`;
  if (os === 'Windows_NT') return `Windows ${version} ${osArch}`;
  return `${os} ${version} ${osArch}`.trim();
}

const MACOS_SYSTEM_VERSION_PLIST = '/System/Library/CoreServices/SystemVersion.plist';

function macOsProductVersion(): string | undefined {
  try {
    const plist = readFileSync(MACOS_SYSTEM_VERSION_PLIST, 'utf-8');
    const version = /<key>ProductVersion<\/key>\s*<string>([^<]*)<\/string>/.exec(plist)?.[1]?.trim();
    return version !== undefined && version.length > 0 ? version : undefined;
  } catch {
    return undefined;
  }
}

function asciiHeader(value: string, fallback = 'unknown'): string {
  const cleaned = value.replaceAll(/[^\u0020-\u007E]/g, '').trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

function requiredAsciiHeader(value: string, fieldName: string): string {
  const cleaned = asciiHeader(value, '');
  if (cleaned.length === 0) {
    throw new Error(`${fieldName} must be a non-empty ASCII string.`);
  }
  return cleaned;
}
