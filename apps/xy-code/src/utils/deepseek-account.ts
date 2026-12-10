import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { arch, platform, release } from 'node:os';
import { join } from 'node:path';

import { getDataDir } from '#/utils/paths';

const AUTH_API = 'https://platform.deepseek.com/auth-api/v0/dsh';
const CALLBACK_PATH = '/oauth/callback';
const LOGIN_TIMEOUT_MS = 600_000;
const DEVICE_FILE = 'deepseek-device.json';
const PROVIDER_ID = 'deepseek-account';
const TOKEN_HEADER = 'x-dsh-auth-token';
const BASE_URL = 'https://api.deepseek.com/anthropic';

interface PlatformEnvelope {
  code?: number;
  data?: { biz_code?: number; biz_data?: unknown };
}

export interface DeepSeekLoginOptions {
  readonly version: string;
  readonly signal?: AbortSignal;
  readonly onAuthorizeUrl?: (url: string) => void;
}

export interface DeepSeekConfigShape {
  providers: Record<string, unknown>;
  models: Record<string, unknown>;
  defaultModel?: string | undefined;
}

function locale(): 'zh_CN' | 'en_US' {
  const value = process.env['LC_ALL'] ?? process.env['LANG'] ?? '';
  return value.toLowerCase().startsWith('zh') ? 'zh_CN' : 'en_US';
}

function clientHeaders(version: string): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-client-bundle-id': '',
    'x-client-platform': 'web',
    'x-client-version': version,
    'x-client-locale': locale(),
    'x-client-timezone-offset': String(-new Date().getTimezoneOffset() * 60),
  };
}

async function postJson(url: string, body: unknown, signal: AbortSignal, version: string): Promise<unknown> {
  const response = await fetch(url, {
    method: 'POST',
    headers: clientHeaders(version),
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new Error(`http:${String(response.status)}`);
  const payload = (await response.json()) as PlatformEnvelope;
  if (payload.code !== 0 || payload.data?.biz_code !== 0) throw new Error('auth-failed');
  return payload.data?.biz_data;
}

async function persistentDeviceId(): Promise<string> {
  const path = join(getDataDir(), DEVICE_FILE);
  try {
    const stored = JSON.parse(await readFile(path, 'utf8')) as { id?: unknown };
    if (typeof stored.id === 'string' && stored.id.length > 0) return stored.id;
  } catch {}
  const id = randomUUID();
  await writeFile(path, JSON.stringify({ id }), { encoding: 'utf8', mode: 0o600 });
  return id;
}

export async function loginDeepSeekAccount(options: DeepSeekLoginOptions): Promise<string> {
  const controller = new AbortController();
  const forwardAbort = (): void => controller.abort();
  options.signal?.addEventListener('abort', forwardAbort);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, LOGIN_TIMEOUT_MS);
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomBytes(16).toString('base64url');
  const server = createServer();
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const address = server.address();
    if (address === null || typeof address === 'string') throw new Error('network');
    const redirectUri = `http://127.0.0.1:${String(address.port)}${CALLBACK_PATH}`;

    let settle: ((code: string) => void) | null = null;
    let fail: ((error: Error) => void) | null = null;
    const codePromise = new Promise<string>((resolve, reject) => {
      settle = resolve;
      fail = reject;
    });
    server.on('request', (request, response) => {
      let url: URL;
      try {
        url = new URL(request.url ?? '/', redirectUri);
      } catch {
        response.writeHead(400).end();
        return;
      }
      if (request.method !== 'GET' || url.pathname !== CALLBACK_PATH) {
        response.writeHead(404).end();
        return;
      }
      const receivedState = url.searchParams.get('state') ?? '';
      const receivedCode = url.searchParams.get('code');
      if (receivedCode === null || receivedState !== state) {
        response.writeHead(400, { 'content-type': 'text/html; charset=utf-8' }).end(callbackPage(false));
        return;
      }
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(callbackPage(true));
      settle?.(receivedCode);
    });
    controller.signal.addEventListener('abort', () => {
      fail?.(new Error(timedOut ? 'timeout' : 'cancelled'));
    });

    const init = (await postJson(
      `${AUTH_API}/auth_init`,
      {
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state,
        redirect_uri: redirectUri,
        locale: locale(),
        login_source: 'web',
      },
      controller.signal,
      options.version,
    )) as { authorize_url?: unknown } | null;
    if (typeof init?.authorize_url !== 'string') throw new Error('auth-failed');
    options.onAuthorizeUrl?.(init.authorize_url);
    const code = await codePromise;

    const exchange = (await postJson(
      `${AUTH_API}/auth_exchange`,
      {
        code,
        code_verifier: verifier,
        redirect_uri: redirectUri,
        device_id: await persistentDeviceId(),
        device_model: `${platform()}-${arch()}`,
        os_version: release(),
      },
      controller.signal,
      options.version,
    )) as { token?: unknown } | null;
    if (typeof exchange?.token !== 'string' || exchange.token.length === 0) throw new Error('auth-failed');
    return exchange.token;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', forwardAbort);
    server.close();
  }
}

export function hasDeepSeekAccount(config: DeepSeekConfigShape): boolean {
  const provider = config.providers[PROVIDER_ID] as { customHeaders?: Record<string, unknown> } | undefined;
  const token = provider?.customHeaders?.[TOKEN_HEADER];
  return typeof token === 'string' && token.length > 0;
}

export function deepSeekProviderId(): string {
  return PROVIDER_ID;
}

export function applyDeepSeekAccount(config: DeepSeekConfigShape, token: string): void {
  const existing = (config.providers[PROVIDER_ID] ?? {}) as Record<string, unknown>;
  config.providers[PROVIDER_ID] = {
    ...existing,
    type: 'anthropic',
    baseUrl: BASE_URL,
    apiKey: 'unused',
    displayName: 'DeepSeek 账号',
    customHeaders: { ...(existing['customHeaders'] as Record<string, string> | undefined), [TOKEN_HEADER]: token },
  };
  config.models[`${PROVIDER_ID}/deepseek-flash`] = {
    provider: PROVIDER_ID,
    model: 'deepseek-flash',
    maxContextSize: 1048576,
    maxOutputSize: 393216,
    capabilities: ['thinking', 'image_in', 'tool_use'],
    displayName: 'DeepSeek V4.1 Flash (账号)',
    supportEfforts: ['low', 'high', 'max'],
    defaultEffort: 'high',
  };
  config.models[`${PROVIDER_ID}/deepseek-v4-pro`] = {
    provider: PROVIDER_ID,
    model: 'deepseek-v4-pro',
    maxContextSize: 1048576,
    maxOutputSize: 393216,
    capabilities: ['thinking', 'tool_use'],
    displayName: 'DeepSeek V4 Pro (账号)',
    supportEfforts: ['low', 'high', 'max'],
    defaultEffort: 'high',
  };
  if (config.defaultModel === undefined || config.defaultModel.length === 0) {
    config.defaultModel = `${PROVIDER_ID}/deepseek-flash`;
  }
}

export function removeDeepSeekAccount(config: DeepSeekConfigShape): boolean {
  const had = config.providers[PROVIDER_ID] !== undefined;
  delete config.providers[PROVIDER_ID];
  for (const key of Object.keys(config.models)) {
    if (key.startsWith(`${PROVIDER_ID}/`)) delete config.models[key];
  }
  if (config.defaultModel?.startsWith(`${PROVIDER_ID}/`) === true) {
    config.defaultModel = Object.keys(config.models)[0] ?? '';
  }
  return had;
}

function callbackPage(ok: boolean): string {
  const title = ok ? '已收到 DeepSeek 授权' : '授权失败';
  const body = ok ? '可以关闭此页面，返回终端继续。' : '请关闭此页面，回到终端重试。';
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center"><h2>${title}</h2><p>${body}</p></body></html>`;
}
