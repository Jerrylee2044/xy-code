import { describe, expect, it } from 'vitest';
import { join, resolve } from 'node:path';
import { resolveLegacySourceHome, sameLegacyPath } from '#/migration/legacy-source';

const HOME = resolve('/home/user');
const CWD = resolve('/work/project');

describe('resolveLegacySourceHome', () => {
  it('defaults to ~/.xycode when XY_CODE_SHARE_DIR is unset', () => {
    const r = resolveLegacySourceHome({}, HOME, CWD);
    expect(r).toEqual({ sourceHome: join(HOME, '.xycode'), origin: 'default' });
  });

  it('defaults to ~/.xycode when XY_CODE_SHARE_DIR is empty or blank', () => {
    expect(resolveLegacySourceHome({ XY_CODE_SHARE_DIR: '' }, HOME, CWD).origin).toBe('default');
    expect(resolveLegacySourceHome({ XY_CODE_SHARE_DIR: '   ' }, HOME, CWD).origin).toBe('default');
  });

  it('uses an absolute XY_CODE_SHARE_DIR verbatim', () => {
    const sourceHome = resolve('/data/xycode');
    const r = resolveLegacySourceHome({ XY_CODE_SHARE_DIR: sourceHome }, HOME, CWD);
    expect(r.sourceHome).toBe(sourceHome);
    expect(r.origin).toBe('share-dir');
  });

  it('resolves a relative XY_CODE_SHARE_DIR against the process CWD (old-CLI rule)', () => {
    const r = resolveLegacySourceHome({ XY_CODE_SHARE_DIR: 'relative/xycode' }, HOME, CWD);
    expect(r.sourceHome).toBe(join(CWD, 'relative', 'xycode'));
    expect(r.origin).toBe('share-dir');
  });

  it('does not expand ~ in XY_CODE_SHARE_DIR (old-CLI rule)', () => {
    const r = resolveLegacySourceHome({ XY_CODE_SHARE_DIR: '~/custom' }, HOME, CWD);
    expect(r.sourceHome).toBe(join(CWD, '~/custom'));
  });

  it('resolves skills from ~/.xycode when the share dir is redirected', () => {
    const r = resolveLegacySourceHome({ XY_CODE_SHARE_DIR: '/data/xycode' }, HOME, CWD);
    expect(r.skillsSourceHome).toBe(join(HOME, '.xycode'));
  });

  it('keeps a single source when XY_CODE_SHARE_DIR points at ~/.xycode itself', () => {
    const r = resolveLegacySourceHome({ XY_CODE_SHARE_DIR: join(HOME, '.xycode') }, HOME, CWD);
    expect(r.skillsSourceHome).toBeUndefined();
  });
});

describe('sameLegacyPath', () => {
  it('matches identical and redundant forms', () => {
    expect(sameLegacyPath('/a/b', '/a/b')).toBe(true);
    expect(sameLegacyPath('/a/b/', '/a/b')).toBe(true);
    expect(sameLegacyPath('/a/./b', '/a/b')).toBe(true);
  });

  it('rejects different paths', () => {
    expect(sameLegacyPath('/a/b', '/a/c')).toBe(false);
  });
});
