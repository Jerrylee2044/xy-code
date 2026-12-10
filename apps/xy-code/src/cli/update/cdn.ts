import { valid } from 'semver';
import { z } from 'zod';

import { xyCodeGitHubReleasesApiUrl } from '#/constant/app';

import type { UpdateChannel, UpdateManifest } from './types';

const GITHUB_FETCH_TIMEOUT_MS = 5_000;

const RolloutBatchSchema = z.object({
  percent: z.number().int().min(0).max(100),
  delaySeconds: z.number().int().min(0),
});

export const UpdateManifestSchema = z.object({
  version: z.string().refine((value) => valid(value) !== null, { error: 'invalid semver' }),
  publishedAt: z
    .string()
    .refine((value) => Number.isFinite(Date.parse(value)), { error: 'invalid timestamp' }),
  rollout: z.array(RolloutBatchSchema).readonly().default([]),
});

export interface FetchLatestResult {
  readonly latest: string;
  readonly manifest: UpdateManifest | null;
}

interface GitHubRelease {
  readonly version: string;
  readonly prerelease: boolean;
  readonly publishedAt: string;
}

async function fetchWithTimeout<T>(
  fetchImpl: typeof fetch,
  input: string,
  timeoutMs: number,
  read: (response: Response) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  const operation = (async () => {
    const response = await fetchImpl(input, {
      signal: controller.signal,
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'xy-code-update' },
    });
    return read(response);
  })();
  const aborted = new Promise<never>((_resolve, reject) => {
    controller.signal.addEventListener('abort', () => {
      reject(new Error('aborted'));
    });
  });
  try {
    return await Promise.race([operation, aborted]);
  } finally {
    clearTimeout(timeout);
  }
}

function versionFromTag(tag: unknown): string | null {
  if (typeof tag !== 'string') return null;
  const match = /^v?(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)$/.exec(tag.trim());
  if (match === null || match[1] === undefined) return null;
  return valid(match[1]) === null ? null : match[1];
}

async function fetchReleases(
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<GitHubRelease[]> {
  return fetchWithTimeout(fetchImpl, xyCodeGitHubReleasesApiUrl(), timeoutMs, async (response) => {
    if (!response.ok) {
      throw new Error(`GitHub releases returned HTTP ${String(response.status)}`);
    }
    const payload: unknown = JSON.parse(await response.text());
    if (!Array.isArray(payload)) throw new Error('GitHub releases returned a non-array payload');
    const releases: GitHubRelease[] = [];
    for (const entry of payload) {
      if (typeof entry !== 'object' || entry === null) continue;
      const record = entry as Record<string, unknown>;
      if (record['draft'] === true) continue;
      const version = versionFromTag(record['tag_name']);
      if (version === null) continue;
      const publishedAt = typeof record['published_at'] === 'string' ? record['published_at'] : '';
      releases.push({
        version,
        prerelease: record['prerelease'] === true || version.includes('-'),
        publishedAt: Number.isFinite(Date.parse(publishedAt))
          ? publishedAt
          : new Date(0).toISOString(),
      });
    }
    return releases;
  });
}

function manifestOf(release: GitHubRelease): UpdateManifest {
  return { version: release.version, publishedAt: release.publishedAt, rollout: [] };
}

function newest(
  releases: readonly GitHubRelease[],
  options: { readonly includePrerelease: boolean },
): GitHubRelease | undefined {
  return releases.find((release) => options.includePrerelease || !release.prerelease);
}

export async function fetchLatestVersionFromCdn(
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = GITHUB_FETCH_TIMEOUT_MS,
): Promise<string> {
  const release = newest(await fetchReleases(fetchImpl, timeoutMs), { includePrerelease: false });
  if (release === undefined) throw new Error('no published GitHub release found');
  return release.version;
}

export async function fetchLatestFromCdn(
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = GITHUB_FETCH_TIMEOUT_MS,
): Promise<FetchLatestResult> {
  const release = newest(await fetchReleases(fetchImpl, timeoutMs), { includePrerelease: false });
  if (release === undefined) throw new Error('no published GitHub release found');
  return { latest: release.version, manifest: manifestOf(release) };
}

export interface ChannelFeed {
  readonly channel: UpdateChannel;
  readonly latest: string | null;
  readonly manifest: UpdateManifest | null;
}

export async function fetchChannelFeed(
  channel: UpdateChannel,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = GITHUB_FETCH_TIMEOUT_MS,
): Promise<ChannelFeed> {
  const releases = await fetchReleases(fetchImpl, timeoutMs);
  const release = newest(releases, { includePrerelease: channel === 'canary' });
  if (release === undefined) return { channel, latest: null, manifest: null };
  return { channel, latest: release.version, manifest: manifestOf(release) };
}
