import type { SkillDefinition } from '#/features/skill/catalog/types';
import { parseSkillText } from '#/features/skill/catalog/parser';
import CHECK_XY_CODE_DOCS_BODY from './check-xy-code-docs.md?raw';

const PSEUDO_PATH = 'builtin://check-xy-code-docs';

const parsed = parseSkillText({
  skillMdPath: '/builtin/skills/check-xy-code-docs.md',
  skillDirName: 'check-xy-code-docs',
  source: 'builtin',
  text: CHECK_XY_CODE_DOCS_BODY,
});

export const CHECK_XY_CODE_DOCS_SKILL: SkillDefinition = {
  ...parsed,
  path: PSEUDO_PATH,
  dir: PSEUDO_PATH,
  metadata: {
    ...parsed.metadata,
    type: parsed.metadata.type ?? 'inline',
  },
  productSpecific: true,
};
