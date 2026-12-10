import { createServer } from 'node:http';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { arch, platform, release } from 'node:os';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { app, shell } from 'electron';
import type { DeepSeekAccountActionResult } from '../../shared/deepseek-account';
import { getDeepSeekAccountStatus, writeDeepSeekAccountToken } from './account';

const AUTH_API = 'https://platform.deepseek.com/auth-api/v0/dsh';
const CALLBACK_PATH = '/oauth/callback';
const LOGIN_TIMEOUT_MS = 600_000;

let activeController: AbortController | null = null;

function wireLocale(): 'zh_CN' | 'en_US' {
  return app.getLocale().toLowerCase().startsWith('zh') ? 'zh_CN' : 'en_US';
}

function clientHeaders(): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-client-bundle-id': '',
    'x-client-platform': 'web',
    'x-client-version': app.getVersion(),
    'x-client-locale': wireLocale(),
    'x-client-timezone-offset': String(-new Date().getTimezoneOffset() * 60),
  };
}

interface PlatformEnvelope {
  code?: number;
  data?: { biz_code?: number; biz_data?: unknown };
}

async function postJson(url: string, body: unknown, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, {
    method: 'POST',
    headers: clientHeaders(),
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new Error(`http:${response.status}`);
  const payload = (await response.json()) as PlatformEnvelope;
  if (payload.code !== 0 || payload.data?.biz_code !== 0) throw new Error('auth-failed');
  return payload.data?.biz_data;
}

async function persistentDeviceId(): Promise<string> {
  const path = join(app.getPath('userData'), 'deepseek-account-device.json');
  try {
    const stored = JSON.parse(await readFile(path, 'utf8')) as { id?: unknown };
    if (typeof stored.id === 'string' && stored.id.length > 0) return stored.id;
  } catch {}
  const id = randomUUID();
  await writeFile(path, JSON.stringify({ id }), { encoding: 'utf8', mode: 0o600 });
  return id;
}

function callbackPage(ok: boolean): string {
  const title = ok ? '已收到 DeepSeek 授权' : '授权失败';
  const body = ok ? '可以关闭此页面，返回 XY Code 继续。' : '请关闭此页面，回到 XY Code 重试。';
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center"><h2>${title}</h2><p>${body}</p></body></html>`;
}

export async function loginDeepSeekAccount(): Promise<DeepSeekAccountActionResult> {
  const status = async () => getDeepSeekAccountStatus();
  if (activeController !== null) {
    return { ok: false, reason: 'in-progress', status: await status() };
  }
  const controller = new AbortController();
  activeController = controller;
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
    const redirectUri = `http://127.0.0.1:${address.port}${CALLBACK_PATH}`;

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
    controller.signal.addEventListener('abort', () => fail?.(new Error('cancelled')));

    const init = (await postJson(
      `${AUTH_API}/auth_init`,
      {
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state,
        redirect_uri: redirectUri,
        locale: wireLocale(),
        login_source: 'web',
      },
      controller.signal,
    )) as { authorize_url?: unknown } | null;
    if (typeof init?.authorize_url !== 'string') throw new Error('auth-failed');
    await shell.openExternal(init.authorize_url);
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
    )) as { token?: unknown } | null;
    if (typeof exchange?.token !== 'string' || exchange.token.length === 0) throw new Error('auth-failed');
    if (controller.signal.aborted) throw new Error('cancelled');
    await writeDeepSeekAccountToken(exchange.token);
    return { ok: true, status: await status() };
  } catch (error) {
    const reason = timedOut
      ? 'timeout'
      : controller.signal.aborted
        ? 'cancelled'
        : error instanceof TypeError || (error instanceof Error && error.message.startsWith('http:'))
          ? 'network'
          : 'auth-failed';
    return { ok: false, reason, status: await status() };
  } finally {
    clearTimeout(timer);
    server.close();
    activeController = null;
  }
}

export function cancelDeepSeekLogin(): void {
  activeController?.abort();
}
