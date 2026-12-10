import { describe, expect, it, vi } from 'vitest';

import type { XYCodeRegionProfile } from '@xy-code/xy-code-oauth';

import { handleDesktopCommand } from '#/tui/commands/desktop';
import type { SlashCommandHost } from '#/tui/commands/dispatch';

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

describe('handleDesktopCommand', () => {
  it('shows the GitHub repository URL and opens it in the browser', async () => {
    const host = { showStatus: vi.fn() } as unknown as SlashCommandHost;

    await handleDesktopCommand(host);

    expect(host.showStatus).toHaveBeenCalledWith(expect.stringContaining('https://github.com/Jerrylee2044/xy-code'));
    expect(mocks.openUrl).toHaveBeenCalledWith('https://github.com/Jerrylee2044/xy-code');
  });
});
