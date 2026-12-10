import { describe, expect, it, vi } from 'vitest';

import { EMBEDDED_UI_PREFERENCES_KEY, readXYCodeApiConfig, serverEndpointLabel, uiPreferencesServerKey } from './config';

function setWindowLocation(search: string, origin = 'app://renderer'): void {
  vi.stubGlobal('window', { location: { search, origin } });
}

function setWindowLocationWithSession(search: string, session: Record<string, string>): void {
  vi.stubGlobal('window', {
    location: { search, origin: 'app://renderer' },
    sessionStorage: {
      getItem: (k: string) => session[k] ?? null,
      setItem: (k: string, v: string) => {
        session[k] = v;
      },
      removeItem: (k: string) => {
        delete session[k];
      },
    },
  });
}

describe('xycode_origin query injection (desktop app:// renderer)', () => {
  it('readXYCodeApiConfig prefers the injected origin over env', () => {
    vi.stubEnv('VITE_XY_CODE_SERVER_HTTP_URL', 'http://10.0.0.5:9999');
    setWindowLocation('?xycode_origin=http%3A%2F%2F127.0.0.1%3A4242');

    expect(readXYCodeApiConfig().serverHttpUrl).toBe('http://127.0.0.1:4242');
  });

  it('serverEndpointLabel reflects the injected origin', () => {
    vi.stubEnv('VITE_XY_CODE_SERVER_HTTP_URL', '');
    setWindowLocation('?xycode_origin=http%3A%2F%2F127.0.0.1%3A4242');

    const env = import.meta.env as { DEV: boolean };
    const prevDev = env.DEV;
    env.DEV = false;
    try {
      expect(serverEndpointLabel()).toBe('127.0.0.1:4242');
    } finally {
      env.DEV = prevDev;
    }
  });

  it('falls back to VITE_XY_CODE_SERVER_HTTP_URL when no xycode_origin is present', () => {
    vi.stubEnv('VITE_XY_CODE_SERVER_HTTP_URL', 'http://10.0.0.5:9999');
    setWindowLocation('');

    expect(readXYCodeApiConfig().serverHttpUrl).toBe('http://10.0.0.5:9999');
    expect(serverEndpointLabel()).toBe('10.0.0.5:9999');
  });

  it('survives a reload that dropped the query string (sessionStorage cache)', () => {
    const session: Record<string, string> = {};
    setWindowLocationWithSession('?xycode_origin=http%3A%2F%2F127.0.0.1%3A4242', session);
    expect(readXYCodeApiConfig().serverHttpUrl).toBe('http://127.0.0.1:4242');
    expect(session['xycode-desktop-server-origin']).toBe('http://127.0.0.1:4242');
    setWindowLocationWithSession('', session);
    expect(readXYCodeApiConfig().serverHttpUrl).toBe('http://127.0.0.1:4242');
  });

  it('a fresh launch query overwrites the stored origin', () => {
    const session: Record<string, string> = {
      'xycode-desktop-server-origin': 'http://127.0.0.1:1111',
    };
    setWindowLocationWithSession('?xycode_origin=http%3A%2F%2F127.0.0.1%3A2222', session);
    expect(readXYCodeApiConfig().serverHttpUrl).toBe('http://127.0.0.1:2222');
    expect(session['xycode-desktop-server-origin']).toBe('http://127.0.0.1:2222');
  });
});

describe('UI preferences server key', () => {
  it('stays the same for the embedded server whatever port it got this launch', () => {
    setWindowLocation('?xycode_origin=http%3A%2F%2F127.0.0.1%3A4242&xycode_embedded=1');
    const first = uiPreferencesServerKey();
    setWindowLocation('?xycode_origin=http%3A%2F%2F127.0.0.1%3A5353&xycode_embedded=1');

    expect(first).toBe(EMBEDDED_UI_PREFERENCES_KEY);
    expect(uiPreferencesServerKey()).toBe(first);
  });

  it('keeps the embedded key after a reload that dropped the query string', () => {
    const session: Record<string, string> = {};
    setWindowLocationWithSession('?xycode_origin=http%3A%2F%2F127.0.0.1%3A4242&xycode_embedded=1', session);
    uiPreferencesServerKey();
    setWindowLocationWithSession('', session);

    expect(uiPreferencesServerKey()).toBe(EMBEDDED_UI_PREFERENCES_KEY);
  });

  it('uses the server address for an external server, even after an embedded launch in this window', () => {
    const session: Record<string, string> = {};
    setWindowLocationWithSession('?xycode_origin=http%3A%2F%2F127.0.0.1%3A4242&xycode_embedded=1', session);
    uiPreferencesServerKey();
    setWindowLocationWithSession('?xycode_origin=https%3A%2F%2Fremote.example.com', session);

    expect(uiPreferencesServerKey()).toBe('https://remote.example.com');
    setWindowLocationWithSession('', session);
    expect(uiPreferencesServerKey()).toBe('https://remote.example.com');
  });
});
