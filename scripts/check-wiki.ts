// Checks the wiki clone against the rules in lib/wikiCheck.ts.
//
// Run from the repo root: bun scripts/check-wiki.ts wiki
// Prints one line per problem and exits 1, or prints "wiki ok: <n> pages".

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkWiki, PROCESS_PAGES, type WikiPage } from './lib/wikiCheck.ts';

const wikiDir = process.argv[2];
if (!wikiDir) {
  console.error('usage: bun scripts/check-wiki.ts <wikiDir>');
  process.exit(2);
}

const repoRoot = resolve(import.meta.dir, '..');
const pages: WikiPage[] = readdirSync(wikiDir)
  .filter(file => file.endsWith('.md'))
  .map(file => ({ name: file.slice(0, -3), text: readFileSync(join(wikiDir, file), 'utf8').replace(/\r\n/g, '\n') }));

const problems = checkWiki(pages, repoPath => existsSync(join(repoRoot, repoPath)), PROCESS_PAGES);
for (const { page, kind, detail } of problems) console.log(`${page}: ${kind}: ${detail}`);

if (problems.length > 0) process.exit(1);
console.log(`wiki ok: ${pages.length} pages`);
