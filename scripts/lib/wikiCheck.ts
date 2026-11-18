// Checks the GitHub wiki (a separate clone, usually ./wiki) against the rules
// in its Maintaining-this-Wiki page: every wiki link points at a page that
// exists, every repo path a page cites still exists, every page says which
// commit it was last checked against, and process pages keep the template
// headings. Pure: the caller supplies the pages and a path-exists check
// (scripts/check-wiki.ts reads them from disk).

export interface WikiPage {
  name: string;
  text: string;
}

export type WikiProblemKind = 'missing-page-link' | 'missing-path' | 'missing-heading' | 'missing-checked-line';

export interface WikiProblem {
  page: string;
  kind: WikiProblemKind;
  detail: string;
}

export const PROCESS_PAGES: ReadonlySet<string> = new Set([
  'Managing-Users',
  'Sign-In-and-Sessions',
  'Building-Build-Sheet-Modules',
  'Filling-and-Submitting-a-Build-Sheet',
  'Reviewing-and-Editing-Submissions',
  'Submission-PDFs',
  'Audit-Log',
]);

const PROCESS_HEADINGS = ['What it is', 'How it works', "How it's tested", 'Gotchas', 'Related'];
const CHECKED_LINE = /^> .*Last checked against `[0-9a-f]{7,}` on \d{4}-\d{2}-\d{2}\./m;
const PAGES_WITHOUT_CHECKED_LINE = new Set(['_Sidebar', '_Footer']);
const REPO_ROOTS = ['frontend/', 'supabase/', 'scripts/', 'docs/', '.github/'];

// `[text](Target)` where Target is a bare page name: no scheme, anchor-only
// link or file extension. An anchor on a page link (`Page#part`) is dropped.
// Code (fenced blocks and inline spans) is examples, not links.
function withoutCode(text: string): string {
  return text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}

function pageLinks(text: string): string[] {
  const targets = [...withoutCode(text).matchAll(/\]\(([^)\s]+)\)/g)].map(match => match[1]);
  return targets
    .filter(target => !target.startsWith('#') && !target.includes(':') && !target.includes('.'))
    .map(target => target.split('#')[0]);
}

// Backticked tokens under a repo root, with a trailing `:line` removed.
function repoPaths(text: string): string[] {
  const tokens = [...text.matchAll(/`([^`\s]+)`/g)].map(match => match[1].replace(/:\d+(-\d+)?$/, ''));
  return tokens.filter(token => REPO_ROOTS.some(root => token.startsWith(root)));
}

function missingHeadings(text: string): string[] {
  return PROCESS_HEADINGS.filter(heading => !text.includes(`\n## ${heading}\n`) && !text.startsWith(`## ${heading}\n`));
}

function problemsIn(
  page: WikiPage,
  pageNames: ReadonlySet<string>,
  pathExists: (repoPath: string) => boolean,
  processPages: ReadonlySet<string>
): WikiProblem[] {
  const problem = (kind: WikiProblemKind) => (detail: string): WikiProblem => ({ page: page.name, kind, detail });
  const checkedLine = PAGES_WITHOUT_CHECKED_LINE.has(page.name) || CHECKED_LINE.test(page.text)
    ? []
    : [problem('missing-checked-line')('Last checked against `<sha>` on <date>.')];
  return [
    ...checkedLine,
    ...pageLinks(page.text).filter(target => !pageNames.has(target)).map(problem('missing-page-link')),
    ...repoPaths(page.text).filter(path => !pathExists(path)).map(problem('missing-path')),
    ...(processPages.has(page.name) ? missingHeadings(`\n${page.text}\n`).map(problem('missing-heading')) : []),
  ];
}

export function checkWiki(
  pages: WikiPage[],
  pathExists: (repoPath: string) => boolean,
  processPages: ReadonlySet<string>
): WikiProblem[] {
  const pageNames = new Set(pages.map(page => page.name));
  return pages.flatMap(page => problemsIn(page, pageNames, pathExists, processPages));
}
