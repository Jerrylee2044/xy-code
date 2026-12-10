import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  app: {
    isPackaged: true,
    getVersion: vi.fn(() => '1.1.0'),
    getPath: vi.fn(() => '/tmp/userData'),
    setAsDefaultProtocolClient: vi.fn(),
    relaunch: vi.fn(),
    exit: vi.fn(),
  },
  markCleanExit: vi.fn(),
  log: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('electron', () => ({ app: mocks.app }));
vi.mock('../../../src/main/app/launch-state', () => ({ markCleanExit: mocks.markCleanExit }));
vi.mock('../../../src/main/diagnostics/log', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/main/diagnostics/log')>();
  return { ...actual, log: mocks.log };
});

import {
  CANARY_DEEP_LINK_SCHEME,
  DEEP_LINK_SCHEME,
  deepLinkSchemeAvailable,
  extractDeepLink,
  handleDeepLink,
  isKnownDeepLink,
  registerDeepLinkScheme,
} from '../../../src/main/app/deep-link';
import { scheduleDesktopRelaunch } from '../../../src/main/app/relaunch';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.app.isPackaged = true;
  mocks.app.getVersion.mockReturnValue('1.1.0');
});

describe('isKnownDeepLink', () => {
  it('accepts the auth-success URL', () => {
    expect(isKnownDeepLink('xy-code://auth/success')).toBe(true);
  });

  it('accepts scheme/host case variants but keeps the path case-sensitive', () => {
    expect(isKnownDeepLink('KIMI-CODE://auth/success')).toBe(true);
    expect(isKnownDeepLink('xy-code://AUTH/success')).toBe(true);
    expect(isKnownDeepLink('xy-code://auth/Success')).toBe(false);
  });

  it('rejects unknown paths, schemes, and junk', () => {
    expect(isKnownDeepLink('xy-code://auth/success/extra')).toBe(false);
    expect(isKnownDeepLink('xy-code://auth/failure')).toBe(false);
    expect(isKnownDeepLink('xy-code://open')).toBe(false);
    expect(isKnownDeepLink('https://auth/success')).toBe(false);
    expect(isKnownDeepLink('xy-code:auth/success')).toBe(false);
    expect(isKnownDeepLink('')).toBe(false);
  });

  it('rejects query and fragment', () => {
    expect(isKnownDeepLink('xy-code://auth/success?code=x')).toBe(false);
    expect(isKnownDeepLink('xy-code://auth/success#token=x')).toBe(false);
  });
});

describe('extractDeepLink', () => {
  it('finds a deep link among process arguments', () => {
    expect(extractDeepLink(['XY Code.exe', '--new-chat', 'xy-code://auth/success'])).toBe(
      'xy-code://auth/success',
    );
  });

  it('finds a deep link with an uppercased scheme (same protocol)', () => {
    expect(extractDeepLink(['XY Code.exe', 'KIMI-CODE://unknown/path'])).toBe(
      'KIMI-CODE://unknown/path',
    );
  });

  it('finds a canary deep link among process arguments', () => {
    expect(extractDeepLink(['XY Code Canary.exe', 'xy-code-canary://pr-preview/6054'])).toBe(
      'xy-code-canary://pr-preview/6054',
    );
    expect(extractDeepLink(['XY Code Canary.exe', 'KIMI-CODE-CANARY://unknown'])).toBe(
      'KIMI-CODE-CANARY://unknown',
    );
  });

  it('returns undefined for a plain relaunch argv', () => {
    expect(extractDeepLink(['XY Code.exe'])).toBeUndefined();
    expect(extractDeepLink(['electron', '.', '--workspace=/work/xycode'])).toBeUndefined();
  });
});

describe('registerDeepLinkScheme', () => {
  const realPlatform = process.platform;

  afterEach(() => {
    Object.defineProperty(process, 'platform', { value: realPlatform, enumerable: true, configurable: true });
  });

  function asWindows(): void {
    Object.defineProperty(process, 'platform', { value: 'win32', enumerable: true, configurable: true });
  }

  function asMac(): void {
    Object.defineProperty(process, 'platform', { value: 'darwin', enumerable: true, configurable: true });
  }

  it('no-ops in packaged builds on macOS/Linux (Info.plist / desktop file register it)', () => {
    asMac();
    mocks.app.isPackaged = true;
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).not.toHaveBeenCalled();
  });

  it('registers the scheme for unpackaged dev launches on Windows/Linux', () => {
    asWindows();
    mocks.app.isPackaged = false;
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).toHaveBeenCalledWith(
      DEEP_LINK_SCHEME,
      process.execPath,
      [process.argv[1] ?? '.'],
    );
  });

  it('no-ops on macOS dev — registration would claim the bare Electron.app runtime', () => {
    asMac();
    mocks.app.isPackaged = false;
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).not.toHaveBeenCalled();
  });

  it('repairs stable protocol registration on Windows when packaged', () => {
    asWindows();
    mocks.app.isPackaged = true;
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).toHaveBeenCalledWith(DEEP_LINK_SCHEME);
  });

  it.each(['1', 'quiet'])('skips registration in e2e mode %s so tests never take over the system handler', (mode) => {
    asWindows();
    mocks.app.isPackaged = false;
    vi.stubEnv('XY_CODE_DESKTOP_E2E', mode);
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).not.toHaveBeenCalled();
  });

  it.each([
    ['packaged stable builds on macOS', 'darwin', true, '1.1.0', true],
    ['unpackaged dev launches on Windows', 'win32', false, '1.1.0', true],
    ['unpackaged dev launches on macOS', 'darwin', false, '1.1.0', false],
    ['canary builds', 'win32', true, '1.1.1-canary.1', false],
    ['preview builds', 'darwin', true, '1.1.1-preview.123.1.g12345678', false],
  ])('reports whether %s open xy-code:// links', (_case, platform, packaged, version, available) => {
    Object.defineProperty(process, 'platform', { value: platform, enumerable: true, configurable: true });
    mocks.app.isPackaged = packaged;
    mocks.app.getVersion.mockReturnValue(version);
    expect(deepLinkSchemeAvailable()).toBe(available);
  });

  it('reports xy-code:// links as unavailable in e2e mode', () => {
    asWindows();
    mocks.app.isPackaged = false;
    vi.stubEnv('XY_CODE_DESKTOP_E2E', '1');
    expect(deepLinkSchemeAvailable()).toBe(false);
  });

  it('repairs isolated canary protocol registration on Windows without touching stable scheme', () => {
    asWindows();
    mocks.app.isPackaged = true;
    mocks.app.getVersion.mockReturnValue('1.1.1-canary.1');
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).toHaveBeenCalledExactlyOnceWith(CANARY_DEEP_LINK_SCHEME);
  });

  it('registers canary scheme for unpackaged dev canary launches on Windows', () => {
    asWindows();
    mocks.app.isPackaged = false;
    vi.stubEnv('XY_CODE_DESKTOP_CANARY', 'true');
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).toHaveBeenCalledExactlyOnceWith(
      CANARY_DEEP_LINK_SCHEME,
      process.execPath,
      [process.argv[1] ?? '.'],
    );
  });

  it('does not register any protocol scheme for preview builds', () => {
    asWindows();
    mocks.app.getVersion.mockReturnValue('1.1.1-preview.123.1.g12345678');
    registerDeepLinkScheme();
    expect(mocks.app.setAsDefaultProtocolClient).not.toHaveBeenCalled();
  });

  it('swallows OS registration failures instead of crashing startup', () => {
    mocks.app.isPackaged = false;
    mocks.app.setAsDefaultProtocolClient.mockImplementationOnce(() => {
      throw new Error('registry write failed');
    });
    expect(() => registerDeepLinkScheme()).not.toThrow();
  });
});

describe('handleDeepLink', () => {
  it('shows the main window for the whitelisted auth-success URL', () => {
    const showMainWindow = vi.fn();
    handleDeepLink('xy-code://auth/success', showMainWindow);
    expect(showMainWindow).toHaveBeenCalledOnce();
  });

  it('wakes the renderer after showing the window for a whitelisted URL', () => {
    const showMainWindow = vi.fn();
    const notifyAuth = vi.fn();
    handleDeepLink('xy-code://auth/success', showMainWindow, notifyAuth);
    expect(notifyAuth).toHaveBeenCalledOnce();
    expect(showMainWindow.mock.invocationCallOrder[0]).toBeLessThan(
      notifyAuth.mock.invocationCallOrder[0]!,
    );
  });

  it('does not wake the renderer for an unknown URL', () => {
    const showMainWindow = vi.fn();
    const notifyAuth = vi.fn();
    handleDeepLink('xy-code://unknown/path', showMainWindow, notifyAuth);
    expect(showMainWindow).not.toHaveBeenCalled();
    expect(notifyAuth).not.toHaveBeenCalled();
  });

  it('shows the main window for a case-variant of the whitelisted URL', () => {
    const showMainWindow = vi.fn();
    handleDeepLink('KIMI-CODE://AUTH/success', showMainWindow);
    expect(showMainWindow).toHaveBeenCalledOnce();
  });

  it('ignores unknown URLs', () => {
    const showMainWindow = vi.fn();
    handleDeepLink('xy-code://unknown/path', showMainWindow);
    expect(showMainWindow).not.toHaveBeenCalled();
  });

  it('redacts query and fragment before logging an unknown URL', () => {
    handleDeepLink('xy-code://unknown/path?code=secret#token=abc', vi.fn());
    expect(mocks.log.warn).toHaveBeenCalledWith(
      '[xycode-desktop] ignoring unknown deep link: xy-code://unknown/path',
    );
  });
});

describe('workspace deep links', () => {
  it.each(['', '/'])('opens an encoded absolute workspace with pathname "%s"', (pathname) => {
    const root = resolve('项目 & a#b%');
    const show = vi.fn();
    const auth = vi.fn();
    const open = vi.fn();
    handleDeepLink(`xy-code://open${pathname}?root=${encodeURIComponent(root)}&new=1`, show, auth, open);
    expect(show).toHaveBeenCalledOnce();
    expect(open).toHaveBeenCalledExactlyOnceWith(root);
    expect(show.mock.invocationCallOrder[0]).toBeLessThan(open.mock.invocationCallOrder[0]!);
    expect(auth).not.toHaveBeenCalled();
  });

  it.each(['', 'relative', '../project'])('rejects invalid root %s', (root) => {
    expect(isKnownDeepLink(`xy-code://open?root=${encodeURIComponent(root)}`)).toBe(false);
  });

  it.each(['', '&new=1'])('opens the decoded workspace without notifying auth %s', (suffix) => {
    const root = '/tmp/项目 & a#b%';
    const show = vi.fn();
    const auth = vi.fn();
    const open = vi.fn();
    handleDeepLink(`xy-code://open?root=${encodeURIComponent(root)}${suffix}`, show, auth, open);
    expect(show).toHaveBeenCalledOnce();
    expect(open).toHaveBeenCalledWith(root);
    expect(auth).not.toHaveBeenCalled();
  });

  it.each([
    'xy-code://open?root=/tmp&new=0',
    'xy-code://open/extra?root=/tmp',
    'xy-code://open?root=/tmp#fragment',
    'xy-code://open?root=/tmp&root=/other',
    'xy-code://open?root=/tmp%00',
    'xy-code://user@open?root=/tmp',
    'https://open?root=/tmp',
    'xy-code://open//?root=/tmp',
    'xy-code://open/?root=relative',
    'xy-code://open/?root=/tmp&new=0',
    'xy-code://open/?root=/tmp#fragment',
    'xy-code://open/?root=/tmp&root=/other',
    'xy-code://open/?root=/tmp%00',
    'xy-code://user@open/?root=/tmp',
  ])('ignores malformed workspace links: %s', (url) => {
    const show = vi.fn();
    const open = vi.fn();
    handleDeepLink(url, show, vi.fn(), open);
    expect(show).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});

describe('session deep links', () => {
  it.each([
    ['xy-code://sessions/session_00000000-0000-4000-8000-000000000003', 'session_00000000-0000-4000-8000-000000000003'],
    ['KIMI-CODE://SESSIONS/Session_1', 'Session_1'],
  ])('opens the session in %s after showing the window', (url, sessionId) => {
    const show = vi.fn();
    const auth = vi.fn();
    const openWorkspace = vi.fn();
    const openSession = vi.fn();
    handleDeepLink(url, show, auth, openWorkspace, openSession);
    expect(show).toHaveBeenCalledOnce();
    expect(openSession).toHaveBeenCalledExactlyOnceWith(sessionId);
    expect(show.mock.invocationCallOrder[0]).toBeLessThan(openSession.mock.invocationCallOrder[0]!);
    expect(auth).not.toHaveBeenCalled();
    expect(openWorkspace).not.toHaveBeenCalled();
  });

  it.each([
    'xy-code://sessions',
    'xy-code://sessions/',
    'xy-code://sessions/session_1/',
    'xy-code://sessions/wd_app/session_1',
    'xy-code://sessions/session_1?prompt=hi',
    'xy-code://sessions/session_1#turn',
    'xy-code://sessions/session%2F1',
    'xy-code://sessions/..',
    'xy-code://user@sessions/session_1',
    `xy-code://sessions/${'a'.repeat(129)}`,
    'xy-code://session/session_1',
    'https://sessions/session_1',
  ])('ignores malformed session links: %s', (url) => {
    const show = vi.fn();
    const openSession = vi.fn();
    expect(isKnownDeepLink(url)).toBe(false);
    handleDeepLink(url, show, vi.fn(), vi.fn(), openSession);
    expect(show).not.toHaveBeenCalled();
    expect(openSession).not.toHaveBeenCalled();
  });
});

describe('canary PR preview deep links', () => {
  it.each([
    ['xy-code-canary://pr-preview/6054', 6054],
    ['KIMI-CODE-CANARY://PR-PREVIEW/42', 42],
    ['xy-code-canary://pr-preview?pr=6054', 6054],
    ['xy-code-canary://pr-preview/?pr=999999999', 999999999],
  ])('opens PR preview modal prefill for %s in canary builds after showing the window', (url, pr) => {
    mocks.app.getVersion.mockReturnValue('1.41.0-canary.1');
    const show = vi.fn();
    const auth = vi.fn();
    const openWorkspace = vi.fn();
    const openSession = vi.fn();
    const openPrPreview = vi.fn();
    expect(isKnownDeepLink(url)).toBe(true);
    handleDeepLink(url, show, auth, openWorkspace, openSession, openPrPreview);
    expect(show).toHaveBeenCalledOnce();
    expect(openPrPreview).toHaveBeenCalledExactlyOnceWith(pr);
    expect(show.mock.invocationCallOrder[0]).toBeLessThan(openPrPreview.mock.invocationCallOrder[0]!);
    expect(auth).not.toHaveBeenCalled();
    expect(openWorkspace).not.toHaveBeenCalled();
    expect(openSession).not.toHaveBeenCalled();
  });

  it('accepts canary PR preview links in unpackaged local dev builds', () => {
    mocks.app.isPackaged = false;
    mocks.app.getVersion.mockReturnValue('1.41.0');
    expect(isKnownDeepLink('xy-code-canary://pr-preview/6054')).toBe(true);
  });

  it('isolates schemes across packaged channels', () => {
    mocks.app.isPackaged = true;
    mocks.app.getVersion.mockReturnValue('1.41.0');
    expect(isKnownDeepLink('xy-code-canary://pr-preview/6054')).toBe(false);

    mocks.app.getVersion.mockReturnValue('1.41.0-canary.1');
    expect(isKnownDeepLink('xy-code://sessions/session_1')).toBe(false);
    expect(isKnownDeepLink('xy-code://open?root=/tmp')).toBe(false);
    expect(isKnownDeepLink('xy-code://auth/success')).toBe(false);
    expect(isKnownDeepLink('xy-code-canary://sessions/session_1')).toBe(false);
    expect(isKnownDeepLink('xy-code-canary://open?root=/tmp')).toBe(false);
    expect(isKnownDeepLink('xy-code-canary://auth/success')).toBe(false);

    mocks.app.getVersion.mockReturnValue('1.41.0-preview.123.1.g12345678');
    expect(isKnownDeepLink('xy-code-canary://pr-preview/6054')).toBe(false);
  });

  it.each([
    'xy-code-canary://pr-preview',
    'xy-code-canary://pr-preview/',
    'xy-code-canary://pr-preview/0',
    'xy-code-canary://pr-preview/0123',
    'xy-code-canary://pr-preview/-5',
    'xy-code-canary://pr-preview/6054/',
    'xy-code-canary://pr-preview/6054/extra',
    'xy-code-canary://pr-preview/1000000000',
    'xy-code-canary://pr-preview/abc',
    'xy-code-canary://pr-preview/6054?pr=6054',
    'xy-code-canary://pr-preview?pr=0',
    'xy-code-canary://pr-preview?pr=6054&pr=6055',
    'xy-code-canary://pr-preview?pr=6054&auto=1',
    'xy-code-canary://pr-preview/6054#now',
    'xy-code-canary://user@pr-preview/6054',
    'xy-code://pr-preview/6054',
  ])('ignores malformed PR preview link: %s', (url) => {
    mocks.app.getVersion.mockReturnValue('1.41.0-canary.1');
    const show = vi.fn();
    const openPrPreview = vi.fn();
    expect(isKnownDeepLink(url)).toBe(false);
    handleDeepLink(url, show, vi.fn(), vi.fn(), vi.fn(), openPrPreview);
    expect(show).not.toHaveBeenCalled();
    expect(openPrPreview).not.toHaveBeenCalled();
  });

  it('strips cold-launch deep-link URLs and --no-pr-preview when scheduling desktop relaunch', async () => {
    const originalArgv = process.argv;
    process.argv = [
      'XY Code Canary.exe',
      '--workspace=/work/xycode',
      '--no-pr-preview',
      'xy-code-canary://pr-preview/6054',
    ];
    try {
      scheduleDesktopRelaunch();
      await vi.waitFor(() => expect(mocks.app.exit).toHaveBeenCalledExactlyOnceWith(0));
      expect(mocks.app.relaunch).toHaveBeenCalledExactlyOnceWith({
        args: ['--workspace=/work/xycode'],
      });
    } finally {
      process.argv = originalArgv;
    }
  });
});
