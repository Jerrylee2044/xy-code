import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changesetProblems, main } from './changesets.mjs';

const config = { ignore: ['@xy-code/app-components', '@xy-code/app-ui'] };

await test('changesetProblems accepts product, library and empty frontmatter changesets', () => {
  const files = [
    { file: '.changeset/product.md', text: '---\n"@xy-code/xy-code": patch\n"xy-code-app": minor\n---\n\nFix a bug.\n' },
    { file: '.changeset/crlf.md', text: '---\r\n"xy-code": major\r\n---\r\nWindows fix.\r\n' },
    { file: '.changeset/empty.md', text: '---\n---\n' },
    { file: '.changeset/no-trailing-newline.md', text: '---\n"@xy-code/agent-core-v2": patch\n---' },
  ];
  assert.deepEqual(changesetProblems(config, files), []);
});

await test('changesetProblems rejects changesets that reference ignored packages, alone or mixed', () => {
  for (const text of [
    '---\n"@xy-code/app-components": patch\n---\n\nInternal UI change.\n',
    '---\n"@xy-code/app-ui": patch\n"@xy-code/xy-code": patch\n---\n\nMixed change.\n',
  ]) {
    const problems = changesetProblems(config, [{ file: '.changeset/ui.md', text }]);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /is in \.changeset\/config\.json "ignore", so changeset version never consumes this file/);
  }
});

await test('changesetProblems rejects malformed frontmatter and bump levels', () => {
  const cases = [
    ['no frontmatter', 'Just a summary.\n', /missing or invalid "---" frontmatter/],
    ['array frontmatter', '---\n- "@xy-code/xy-code"\n---\n', /frontmatter must map package names to bump levels/],
    ['invalid bump', '---\n"@xy-code/xy-code": feature\n---\n', /has invalid bump level "feature"/],
    ['invalid yaml', '---\n"@xy-code/xy-code": [patch\n---\n', /invalid YAML frontmatter/],
  ];
  for (const [name, text, pattern] of cases) {
    const problems = changesetProblems(config, [{ file: `.changeset/${name}.md`, text }]);
    assert.equal(problems.length, 1, name);
    assert.match(problems[0], pattern, name);
  }
});

await test('repository changesets only reference non-ignored packages', () => {
  assert.equal(main([]), 0);
});
