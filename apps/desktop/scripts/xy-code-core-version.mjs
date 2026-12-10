import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const CANDIDATES = [
  fileURLToPath(new URL('../../xy-code/package.json', import.meta.url)),
  join(process.cwd(), '../xy-code/package.json'),
  join(process.cwd(), 'apps/xy-code/package.json'),
];

const pkgPath = CANDIDATES.find((candidate) => existsSync(candidate));
if (pkgPath === undefined) {
  throw new Error(`xy-code CLI package.json not found; tried:\n${CANDIDATES.join('\n')}`);
}

export const XY_CODE_CORE_VERSION = JSON.parse(readFileSync(pkgPath, 'utf-8')).version;
