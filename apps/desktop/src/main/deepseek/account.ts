import { promises as fs } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type {
  DeepSeekAccountActionResult,
  DeepSeekAccountDetails,
  DeepSeekAccountStatus,
  DeepSeekAccountWallet,
  DeepSeekUsage,
  DeepSeekUsagePoint,
  DeepSeekUsageRange,
} from '../../shared/deepseek-account';

const TOKEN_HEADER = 'x-dsh-auth-token';
const PROVIDER_SECTION = '[providers.deepseek-account]';
const HEADERS_SECTION = '[providers.deepseek-account.custom_headers]';
const ACCOUNT_MODEL_SECTION = '[models."deepseek-account/';
const TOKEN_LINE = new RegExp(`^${TOKEN_HEADER}\\s*=\\s*"([^"]*)"`, 'm');

function homeDirFromEnv(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value !== undefined && value.length > 0 ? value : join(homedir(), fallback);
}

function xyCodeConfigPath(): string {
  return join(homeDirFromEnv('XY_CODE_HOME', '.xy-code'), 'config.toml');
}

function dshCredentialsPath(): string {
  return join(homeDirFromEnv('DSH_HOME', '.dsh'), '.credentials.yaml');
}

async function readText(path: string): Promise<string | null> {
  try {
    return await fs.readFile(path, 'utf8');
  } catch {
    return null;
  }
}

async function writeText(path: string, text: string): Promise<void> {
  const temporary = `${path}.tmp-${process.pid}`;
  await fs.writeFile(temporary, text, { mode: 0o600 });
  await fs.rename(temporary, path);
}

export async function readDshAccountToken(): Promise<string | null> {
  const text = await readText(dshCredentialsPath());
  if (text === null) return null;
  let inDefaultRecord = false;
  let recordIndent = -1;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    const indent = line.length - line.trimStart().length;
    if (trimmed === 'deepseek-account-platform/default:') {
      inDefaultRecord = true;
      recordIndent = indent;
      continue;
    }
    if (!inDefaultRecord) continue;
    if (trimmed.length > 0 && indent <= recordIndent && trimmed.endsWith(':')) {
      inDefaultRecord = false;
      continue;
    }
    const match = /^token:\s*['"]?([^\s'"]+)['"]?$/.exec(trimmed);
    if (match !== null) return match[1] ?? null;
  }
  return null;
}

function escapeToml(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function accountBlock(token: string): string {
  return `
${PROVIDER_SECTION}
type = "anthropic"
base_url = "https://api.deepseek.com/anthropic"
api_key = "unused"
display_name = "DeepSeek 账号"

${HEADERS_SECTION}
${TOKEN_HEADER} = "${escapeToml(token)}"

[models."deepseek-account/deepseek-flash"]
provider = "deepseek-account"
model = "deepseek-flash"
max_context_size = 1048576
max_output_size = 393216
capabilities = [ "thinking", "image_in", "tool_use" ]
display_name = "DeepSeek V4.1 Flash (账号)"
support_efforts = [ "low", "high", "max" ]
default_effort = "high"

[models."deepseek-account/deepseek-v4-pro"]
provider = "deepseek-account"
model = "deepseek-v4-pro"
max_context_size = 1048576
max_output_size = 393216
capabilities = [ "thinking", "tool_use" ]
display_name = "DeepSeek V4 Pro (账号)"
support_efforts = [ "low", "high", "max" ]
default_effort = "high"
`;
}

function withAccountToken(text: string, token: string): string {
  if (TOKEN_LINE.test(text)) {
    return text.replace(TOKEN_LINE, `${TOKEN_HEADER} = "${escapeToml(token)}"`);
  }
  if (!text.includes(PROVIDER_SECTION)) {
    return `${text.trimEnd()}\n${accountBlock(token)}`.replace(/^\n/, '');
  }
  if (text.includes(HEADERS_SECTION)) {
    return text.replace(
      new RegExp(`^${HEADERS_SECTION.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'),
      `${HEADERS_SECTION}\n${TOKEN_HEADER} = "${escapeToml(token)}"`,
    );
  }
  return `${text.trimEnd()}\n${HEADERS_SECTION}\n${TOKEN_HEADER} = "${escapeToml(token)}"\n`;
}

function withoutAccountSections(text: string): string {
  const kept: string[] = [];
  let dropping = false;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      dropping =
        trimmed === PROVIDER_SECTION ||
        trimmed === HEADERS_SECTION ||
        trimmed.startsWith(ACCOUNT_MODEL_SECTION);
    }
    if (!dropping) kept.push(line);
  }
  return `${kept.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

export async function getDeepSeekAccountStatus(): Promise<DeepSeekAccountStatus> {
  const config = (await readText(xyCodeConfigPath())) ?? '';
  const configured = TOKEN_LINE.exec(config)?.[1]?.trim() ?? '';
  const dshToken = await readDshAccountToken();
  return { connected: configured.length > 0, dshSignedIn: dshToken !== null };
}

export async function writeDeepSeekAccountToken(token: string): Promise<void> {
  const current = (await readText(xyCodeConfigPath())) ?? '';
  await writeText(xyCodeConfigPath(), withAccountToken(current, token));
}

export async function connectDeepSeekAccount(): Promise<DeepSeekAccountActionResult> {
  const token = await readDshAccountToken();
  if (token === null) {
    return { ok: false, reason: 'dsh-signed-out', status: await getDeepSeekAccountStatus() };
  }
  const current = (await readText(xyCodeConfigPath())) ?? '';
  try {
    await writeText(xyCodeConfigPath(), withAccountToken(current, token));
  } catch {
    return { ok: false, reason: 'write-failed', status: await getDeepSeekAccountStatus() };
  }
  return { ok: true, status: await getDeepSeekAccountStatus() };
}

export async function disconnectDeepSeekAccount(): Promise<DeepSeekAccountActionResult> {
  const current = await readText(xyCodeConfigPath());
  if (current === null) {
    return { ok: false, reason: 'read-failed', status: await getDeepSeekAccountStatus() };
  }
  try {
    await writeText(xyCodeConfigPath(), withoutAccountSections(current));
  } catch {
    return { ok: false, reason: 'write-failed', status: await getDeepSeekAccountStatus() };
  }
  return { ok: true, status: await getDeepSeekAccountStatus() };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function asAmount(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function firstWallet(value: unknown, amountField: 'balance' | 'amount'): DeepSeekAccountWallet | null {
  if (!Array.isArray(value)) return null;
  const records = value.map(asRecord).filter((entry): entry is Record<string, unknown> => entry !== null);
  const entry = records.find((item) => item['currency'] === 'CNY') ?? records[0];
  if (entry === undefined) return null;
  const currency = asNonEmptyString(entry['currency']);
  const amount = asAmount(entry[amountField]);
  return currency === null || amount === null ? null : { currency, amount };
}

async function fetchPlatform(
  path: string,
  token: string,
  version: string,
  query?: Record<string, number>,
): Promise<unknown> {
  try {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) params.set(key, String(value));
    const suffix = params.size > 0 ? `?${params.toString()}` : '';
    const response = await fetch(`https://platform.deepseek.com${path}${suffix}`, {
      headers: {
        'x-dsh-auth-token': token,
        'x-client-platform': 'web',
        'x-client-version': version,
        'x-client-locale': 'zh_CN',
        'user-agent': `xy-code/${version}`,
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      code?: number;
      data?: { biz_code?: number; biz_data?: unknown };
    };
    if (payload.code !== 0 || payload.data?.biz_code !== 0) return null;
    return payload.data?.biz_data ?? null;
  } catch {
    return null;
  }
}

export async function getDeepSeekAccountDetails(version: string): Promise<DeepSeekAccountDetails | null> {
  const config = (await readText(xyCodeConfigPath())) ?? '';
  const token = TOKEN_LINE.exec(config)?.[1]?.trim() ?? '';
  if (token.length === 0) return null;
  const [profileRaw, summaryRaw] = await Promise.all([
    fetchPlatform('/auth-api/v0/users/current', token, version),
    fetchPlatform('/api/v0/users/get_user_summary', token, version),
  ]);
  if (profileRaw === null && summaryRaw === null) return null;
  const profile = asRecord(profileRaw);
  const identity = asRecord(profile?.['id_profile']);
  const summary = asRecord(summaryRaw);
  return {
    name: asNonEmptyString(identity?.['name']),
    email: asNonEmptyString(profile?.['email']),
    avatarUrl: asNonEmptyString(identity?.['picture']),
    balance: firstWallet(summary?.['normal_wallets'], 'balance'),
    bonus: firstWallet(summary?.['bonus_wallets'], 'balance'),
    totalCost: firstWallet(summary?.['total_costs'], 'amount'),
  };
}

function usageWindow(range: DeepSeekUsageRange, now = new Date()): { start: number; end: number; tz: number } {
  const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const startDate =
    range === 'last7Days'
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)
      : range === 'thisMonth'
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
  const tzSec = -now.getTimezoneOffset() * 60;
  const tz = 3600 * Math.floor(tzSec / 3600);
  const shift = tzSec - tz;
  return {
    start: Math.floor(startDate.getTime() / 1000) + shift,
    end: Math.floor(startOfTomorrow.getTime() / 1000) + shift,
    tz,
  };
}

function usageTotals(value: Record<string, unknown> | null): { requests: number; tokens: number } {
  let requests = 0;
  let tokens = 0;
  const series = Array.isArray(value?.['series']) ? value['series'] : [];
  for (const entry of series) {
    const record = asRecord(entry);
    const buckets = Array.isArray(record?.['buckets']) ? record['buckets'] : [];
    for (const bucket of buckets) {
      const usage = asRecord(asRecord(bucket)?.['usage']);
      requests += asAmount(usage?.['REQUEST']) ?? 0;
      tokens +=
        (asAmount(usage?.['PROMPT_CACHE_HIT_TOKEN']) ?? 0) +
        (asAmount(usage?.['PROMPT_CACHE_MISS_TOKEN']) ?? 0) +
        (asAmount(usage?.['RESPONSE_TOKEN']) ?? 0);
    }
  }
  return { requests, tokens };
}

function costTotals(value: Record<string, unknown> | null): {
  currency: string;
  cost: number;
  daily: DeepSeekUsagePoint[];
} {
  const entries = Array.isArray(value?.['data'])
    ? value['data'].map(asRecord).filter((entry): entry is Record<string, unknown> => entry !== null)
    : [];
  const entry = entries.find((item) => item['currency'] === 'CNY') ?? entries[0];
  const currency = asNonEmptyString(entry?.['currency']) ?? 'CNY';
  const daily = new Map<number, number>();
  let cost = 0;
  const series = Array.isArray(entry?.['series']) ? entry['series'] : [];
  for (const item of series) {
    const record = asRecord(item);
    const buckets = Array.isArray(record?.['buckets']) ? record['buckets'] : [];
    for (const bucket of buckets) {
      const point = asRecord(bucket);
      const time = asAmount(point?.['time']);
      const amount = asAmount(point?.['cost']);
      if (time === null || amount === null) continue;
      cost += amount;
      daily.set(time, (daily.get(time) ?? 0) + amount);
    }
  }
  return {
    currency,
    cost,
    daily: [...daily.entries()].toSorted((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, cost: value })),
  };
}

export async function getDeepSeekUsage(
  range: DeepSeekUsageRange,
  version: string,
): Promise<DeepSeekUsage | null> {
  const config = (await readText(xyCodeConfigPath())) ?? '';
  const token = TOKEN_LINE.exec(config)?.[1]?.trim() ?? '';
  if (token.length === 0) return null;
  const window = usageWindow(range);
  const query = { start: window.start, end: window.end, tz: window.tz };
  const [amountRaw, costRaw] = await Promise.all([
    fetchPlatform('/api/v0/usage/by_api_key/amount', token, version, query),
    fetchPlatform('/api/v0/usage/by_api_key/cost', token, version, query),
  ]);
  if (amountRaw === null && costRaw === null) return null;
  const totals = usageTotals(asRecord(amountRaw));
  const costs = costTotals(asRecord(costRaw));
  return {
    range,
    currency: costs.currency,
    cost: costs.cost,
    requests: totals.requests,
    tokens: totals.tokens,
    daily: costs.daily,
  };
}
