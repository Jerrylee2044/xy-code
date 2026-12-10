import { Command } from 'commander';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { XYCodeRegionProfile } from '@xy-code/xy-code-oauth';

import { registerInstallDesktopCommand } from '#/cli/sub/install-desktop';

const mocks = vi.hoisted(() => ({
  openUrl: vi.fn(),
  currentXYCodeProfile: vi.fn(() => ({ siteBase: 'https://example.com' }) as unknown as XYCodeRegionProfile),
}));

vi.mock('#/utils/open-url', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/utils/open-url')>();
  return { ...actual, openUrl: mocks.openUrl };
});

vi.mock('#/utils/region', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#/utils/region')>();
  return { ...actual, currentXYCodeProfile: mocks.currentXYCodeProfile };
});

describe('xycode install-desktop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prints the GitHub repository URL and opens it in the browser', async () => {
    const program = new Command('xycode');
    registerInstallDesktopCommand(program);
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

    await program.parseAsync(['node', 'xycode', 'install-desktop']);

    expect(write).toHaveBeenCalledWith('https://github.com/Jerrylee2044/xy-code\n');
    expect(mocks.openUrl).toHaveBeenCalledWith('https://github.com/Jerrylee2044/xy-code');
  });

  it('keeps install-app working as a hidden alias', async () => {
    const program = new Command('xycode');
    registerInstallDesktopCommand(program);
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

    await program.parseAsync(['node', 'xycode', 'install-app']);

    expect(write).toHaveBeenCalledWith('https://github.com/Jerrylee2044/xy-code\n');
    expect(mocks.openUrl).toHaveBeenCalledWith('https://github.com/Jerrylee2044/xy-code');
  });
});
