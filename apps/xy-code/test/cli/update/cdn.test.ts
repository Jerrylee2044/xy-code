import { describe, expect, it, vi } from 'vitest';

import { fetchChannelFeed, fetchLatestFromCdn, fetchLatestVersionFromCdn } from '#/cli/update/cdn';
import { xyCodeGitHubReleasesApiUrl } from '#/constant/app';

function release(tag: string, options: { prerelease?: boolean; draft?: boolean; publishedAt?: string } = {}) {
  return {
    tag_name: tag,
    draft: options.draft ?? false,
    prerelease: options.prerelease ?? false,
    published_at: options.publishedAt ?? '2026-06-12T00:00:00.000Z',
  };
}

function mockReleases(releases: readonly unknown[]): typeof fetch {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify(releases),
  })) as unknown as typeof fetch;
}

function mockStatus(status: number): typeof fetch {
  return vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => '',
  })) as unknown as typeof fetch;
}

describe('GitHub Releases feeds', () => {
  it('reads releases from the GitHub API for the fork repository', async () => {
    const f = mockReleases([release('v2.0.0')]);
    await fetchLatestVersionFromCdn(f);
    expect(f).toHaveBeenCalledWith(
      xyCodeGitHubReleasesApiUrl(),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('returns the newest non-prerelease version', async () => {
    const f = mockReleases([
      release('v2.1.0-canary.1', { prerelease: true }),
      release('v2.0.1'),
      release('v2.0.0'),
    ]);
    await expect(fetchLatestVersionFromCdn(f)).resolves.toBe('2.0.1');
  });

  it('ignores drafts and unparsable tags', async () => {
    const f = mockReleases([
      release('v9.9.9', { draft: true }),
      release('nightly'),
      release('v3.0.0'),
    ]);
    await expect(fetchLatestVersionFromCdn(f)).resolves.toBe('3.0.0');
  });

  it('builds a manifest without rollout batches', async () => {
    const f = mockReleases([release('v2.4.0', { publishedAt: '2026-06-01T12:00:00.000Z' })]);
    await expect(fetchLatestFromCdn(f)).resolves.toEqual({
      latest: '2.4.0',
      manifest: {
        version: '2.4.0',
        publishedAt: '2026-06-01T12:00:00.000Z',
        rollout: [],
      },
    });
  });

  it('throws when no published release exists', async () => {
    await expect(fetchLatestVersionFromCdn(mockReleases([]))).rejects.toThrow('no published GitHub release');
  });

  it('propagates HTTP failures', async () => {
    await expect(fetchLatestVersionFromCdn(mockStatus(500))).rejects.toThrow('HTTP 500');
  });
});

describe('fetchChannelFeed', () => {
  const releases = [
    release('v2.2.0-canary.3', { prerelease: true }),
    release('v2.1.0'),
  ];

  it('tracks prereleases on the canary channel', async () => {
    await expect(fetchChannelFeed('canary', mockReleases(releases))).resolves.toMatchObject({
      channel: 'canary',
      latest: '2.2.0-canary.3',
    });
  });

  it('skips prereleases on stable and latest', async () => {
    for (const channel of ['stable', 'latest'] as const) {
      await expect(fetchChannelFeed(channel, mockReleases(releases))).resolves.toMatchObject({
        channel,
        latest: '2.1.0',
      });
    }
  });

  it('reports an empty feed when no release matches', async () => {
    const onlyPrerelease = mockReleases([release('v3.0.0-rc.1', { prerelease: true })]);
    await expect(fetchChannelFeed('stable', onlyPrerelease)).resolves.toEqual({
      channel: 'stable',
      latest: null,
      manifest: null,
    });
  });
});
