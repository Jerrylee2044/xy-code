import { Command } from 'commander';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockLoginDeepSeek, mockGetConfig, mockSetConfig } = vi.hoisted(() => ({
  mockLoginDeepSeek: vi.fn(),
  mockGetConfig: vi.fn(),
  mockSetConfig: vi.fn(),
}));

vi.mock('@xy-code/xy-code-sdk', async () => {
  const actual = await vi.importActual<typeof import('@xy-code/xy-code-sdk')>(
    '@xy-code/xy-code-sdk',
  );
  return {
    ...actual,
    createXYCodeHarness: vi.fn(() => ({
      getConfig: mockGetConfig,
      setConfig: mockSetConfig,
    })),
  };
});

vi.mock('#/utils/deepseek-account', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/utils/deepseek-account')>();
  return {
    ...actual,
    loginDeepSeekAccount: mockLoginDeepSeek,
  };
});

vi.mock('#/utils/open-url', () => ({ openUrl: vi.fn() }));

vi.mock('#/cli/headless-exit', () => ({
  finalizeHeadlessRun: vi.fn(async () => undefined),
}));

import { finalizeHeadlessRun } from '#/cli/headless-exit';
import { registerLoginCommand } from '#/cli/sub/login';
import { openUrl } from '#/utils/open-url';

class ExitCalled extends Error {
  constructor(public code: number | string | null | undefined) {
    super(`process.exit(${String(code)})`);
  }
}

describe('xycode login', () => {
  let exitSpy: ReturnType<typeof vi.spyOn>;
  let stderrSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    mockLoginDeepSeek.mockReset();
    mockGetConfig.mockReset();
    mockSetConfig.mockReset();
    mockGetConfig.mockResolvedValue({ providers: {}, models: {} });
    mockSetConfig.mockResolvedValue(undefined);
    vi.mocked(openUrl).mockReset();
    vi.mocked(finalizeHeadlessRun).mockClear();
    exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number | string | null) => {
      throw new ExitCalled(code);
    }) as never);
    stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation((() => true) as never);
  });

  afterEach(() => {
    exitSpy.mockRestore();
    stderrSpy.mockRestore();
    process.exitCode = undefined;
  });

  function stderrText(): string {
    return stderrSpy.mock.calls.map((call: unknown[]) => String(call[0])).join('');
  }

  it('registers a `login` subcommand on the program', () => {
    const program = new Command('xycode').exitOverride();
    registerLoginCommand(program);
    const login = program.commands.find((command) => command.name() === 'login');
    expect(login?.description()).toContain('DeepSeek');
  });

  it('opens the browser, saves the DeepSeek provider and exits 0', async () => {
    mockLoginDeepSeek.mockImplementation(
      async (options: { onAuthorizeUrl?: (url: string) => void }) => {
        options.onAuthorizeUrl?.('https://platform.deepseek.com/authorize?state=abc');
        return 'token-123';
      },
    );
    const program = new Command('xycode').exitOverride();
    registerLoginCommand(program);

    await program.parseAsync(['node', 'xycode', 'login']);

    expect(openUrl).toHaveBeenCalledWith('https://platform.deepseek.com/authorize?state=abc');
    expect(mockSetConfig).toHaveBeenCalledTimes(1);
    const saved = mockSetConfig.mock.calls[0]?.[0] as {
      providers: Record<string, { customHeaders?: Record<string, string> }>;
      models: Record<string, unknown>;
    };
    expect(saved.providers['deepseek-account']?.customHeaders?.['x-dsh-auth-token']).toBe('token-123');
    expect(saved.models['deepseek-account/deepseek-flash']).toBeDefined();
    expect(stderrText()).toContain('Logged in to DeepSeek account.');
    expect(process.exitCode).toBe(0);
    expect(vi.mocked(finalizeHeadlessRun).mock.calls[0]?.[2]()).toBe(0);
  });

  it('prints "Login cancelled." and exits 1 when interrupted', async () => {
    mockLoginDeepSeek.mockImplementation(async () => {
      process.emit('SIGINT');
      throw new Error('cancelled');
    });
    const program = new Command('xycode').exitOverride();
    registerLoginCommand(program);

    await program.parseAsync(['node', 'xycode', 'login']);

    expect(stderrText()).toContain('Login cancelled.');
    expect(process.exitCode).toBe(1);
    expect(mockSetConfig).not.toHaveBeenCalled();
  });

  it('exits 1 when the flow throws', async () => {
    mockLoginDeepSeek.mockRejectedValue(new Error('auth-failed'));
    const program = new Command('xycode').exitOverride();
    registerLoginCommand(program);

    await program.parseAsync(['node', 'xycode', 'login']);

    expect(stderrText()).toContain('Login failed: auth-failed');
    expect(process.exitCode).toBe(1);
    expect(mockSetConfig).not.toHaveBeenCalled();
  });

  it('still completes when opening the browser fails', async () => {
    vi.mocked(openUrl).mockImplementation(() => {
      throw new Error('no browser');
    });
    mockLoginDeepSeek.mockImplementation(
      async (options: { onAuthorizeUrl?: (url: string) => void }) => {
        options.onAuthorizeUrl?.('https://platform.deepseek.com/authorize?state=abc');
        return 'token-456';
      },
    );
    const program = new Command('xycode').exitOverride();
    registerLoginCommand(program);

    await program.parseAsync(['node', 'xycode', 'login']);

    expect(process.exitCode).toBe(0);
    expect(stderrText()).toContain('Logged in to DeepSeek account.');
  });
});
