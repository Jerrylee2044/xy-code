import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  abbreviateHome,
  getBinDir,
  getDataDir,
  getInputHistoryFile,
  getUpdateInstallStateFile,
  getUpdateStateFile,
} from '#/utils/paths';

beforeEach(() => {
  vi.stubEnv('XY_CODE_HOME', undefined);
});

describe('getDataDir', () => {
  it('returns ~/.xy-code when XY_CODE_HOME is not set', () => {
    expect(getDataDir()).toBe(join(homedir(), '.xy-code'));
  });

  it('returns XY_CODE_HOME when set', () => {
    vi.stubEnv('XY_CODE_HOME', '/tmp/xycode-test-data');
    expect(getDataDir()).toBe('/tmp/xycode-test-data');
  });

  it('returns XY_CODE_HOME even if it is a relative path', () => {
    vi.stubEnv('XY_CODE_HOME', 'relative/path');
    expect(getDataDir()).toBe('relative/path');
  });
});

describe('getBinDir', () => {
  it('returns <dataDir>/bin', () => {
    expect(getBinDir()).toBe(join(homedir(), '.xy-code', 'bin'));
  });

  it('respects XY_CODE_HOME', () => {
    vi.stubEnv('XY_CODE_HOME', '/custom-bin-home');
    expect(getBinDir()).toBe(join('/custom-bin-home', 'bin'));
  });
});

describe('getUpdateStateFile', () => {
  it('returns <dataDir>/updates/latest.json', () => {
    expect(getUpdateStateFile()).toBe(join(homedir(), '.xy-code', 'updates', 'latest.json'));
  });

  it('respects XY_CODE_HOME', () => {
    vi.stubEnv('XY_CODE_HOME', '/updates-home');
    expect(getUpdateStateFile()).toBe(join('/updates-home', 'updates', 'latest.json'));
  });
});

describe('getUpdateInstallStateFile', () => {
  it('returns <dataDir>/updates/install.json', () => {
    expect(getUpdateInstallStateFile()).toBe(
      join(homedir(), '.xy-code', 'updates', 'install.json'),
    );
  });

  it('respects XY_CODE_HOME', () => {
    vi.stubEnv('XY_CODE_HOME', '/updates-home');
    expect(getUpdateInstallStateFile()).toBe(join('/updates-home', 'updates', 'install.json'));
  });
});

describe('getInputHistoryFile', () => {
  it('returns <dataDir>/user-history/<md5(workDir)>.jsonl', () => {
    const workDir = '/home/user/project';
    const hash = createHash('md5').update(workDir, 'utf-8').digest('hex');
    expect(getInputHistoryFile(workDir)).toBe(
      join(homedir(), '.xy-code', 'user-history', `${hash}.jsonl`),
    );
  });

  it('respects XY_CODE_HOME', () => {
    vi.stubEnv('XY_CODE_HOME', '/custom/data');
    const hash = createHash('md5').update('/proj', 'utf-8').digest('hex');
    expect(getInputHistoryFile('/proj')).toBe(
      join('/custom/data', 'user-history', `${hash}.jsonl`),
    );
  });
});

describe('abbreviateHome', () => {
  it('abbreviates POSIX and Windows home prefixes without matching sibling directories', () => {
    expect(abbreviateHome('/Users/alice', '/Users/alice')).toBe('~');
    expect(abbreviateHome('/Users/alice/repo', '/Users/alice')).toBe('~/repo');
    expect(abbreviateHome('/Users/alice/repo', '/Users/alice/')).toBe('~/repo');
    expect(abbreviateHome('/Users/alice2/repo', '/Users/alice')).toBe('/Users/alice2/repo');
    expect(abbreviateHome('C:\\Users\\alice\\repo', 'C:\\Users\\alice')).toBe('~\\repo');
    expect(abbreviateHome('C:/Users/alice/repo', 'C:\\Users\\alice')).toBe('~/repo');
    expect(abbreviateHome('C:\\Users\\alice2\\repo', 'C:\\Users\\alice')).toBe('C:\\Users\\alice2\\repo');
  });
});
