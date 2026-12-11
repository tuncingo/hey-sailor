// Build-time knot checker:  npm run check:knots
// Bundles the TypeScript knot code with rolldown, then verifies every knot against its written spec.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(mkdtempSync(join(tmpdir(), 'knotcheck-')), 'check.mjs');
execFileSync(join(root, 'node_modules/.bin/rolldown'), [join(root, 'scripts/knotcheck.ts'), '-o', out, '--platform', 'node', '--format', 'esm'], { stdio: 'inherit' });
const { run } = await import(pathToFileURL(out).href);
process.exit(run() ? 0 : 1);
