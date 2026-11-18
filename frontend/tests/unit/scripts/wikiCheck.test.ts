import { describe, expect, it } from 'vitest';
import { checkWiki, PROCESS_PAGES, type WikiPage } from '../../../../scripts/lib/wikiCheck';

const CHECKED = '> Summary. Last checked against `a4dde41` on 2026-11-17.';
const allExist = () => true;
const none = new Set<string>();

const processText = (omit?: string) =>
  [CHECKED, ...["What it is", "How it works", "How it's tested", 'Gotchas', 'Related']
    .filter(h => h !== omit)
    .map(h => `## ${h}\ntext`)].join('\n');

describe('checkWiki', () => {
  it('reports a link to a missing page', () => {
    const pages: WikiPage[] = [{ name: 'Home', text: `${CHECKED}\n[X](Nope) [Y](https://a.b) [Z](#here) [F](file.png)` }];
    expect(checkWiki(pages, allExist, none)).toEqual([{ page: 'Home', kind: 'missing-page-link', detail: 'Nope' }]);
  });

  it('accepts a link to an existing page, with or without an anchor', () => {
    const pages: WikiPage[] = [
      { name: 'Home', text: `${CHECKED}\n[A](Other) [B](Other#part)` },
      { name: 'Other', text: CHECKED },
    ];
    expect(checkWiki(pages, allExist, none)).toEqual([]);
  });

  it('ignores links inside inline code and fenced code blocks', () => {
    const text = `${CHECKED}\nUse \`[Text](Page-Name)\`.\n\`\`\`markdown\n[A](Example)\n\`\`\``;
    expect(checkWiki([{ name: 'Home', text }], allExist, none)).toEqual([]);
  });

  it('reports a missing repo path', () => {
    const pages: WikiPage[] = [{ name: 'Home', text: `${CHECKED}\n\`frontend/src/gone.ts:12\` and \`bun run test\`` }];
    const seen: string[] = [];
    const exists = (p: string) => { seen.push(p); return false; };
    expect(checkWiki(pages, exists, none)).toEqual([{ page: 'Home', kind: 'missing-path', detail: 'frontend/src/gone.ts' }]);
    expect(seen).toEqual(['frontend/src/gone.ts']);
  });

  it('checks paths under every repo root it knows', () => {
    const roots = ['frontend/a', 'supabase/b', 'scripts/c', 'docs/d', '.github/e'];
    const pages: WikiPage[] = [{ name: 'Home', text: `${CHECKED}\n${roots.map(r => `\`${r}\``).join(' ')}` }];
    expect(checkWiki(pages, () => false, none).map(p => p.detail)).toEqual(roots);
  });

  it("reports a process page missing a template heading", () => {
    const pages: WikiPage[] = [{ name: 'Audit-Log', text: processText("How it's tested") }];
    expect(checkWiki(pages, allExist, new Set(['Audit-Log']))).toEqual([
      { page: 'Audit-Log', kind: 'missing-heading', detail: "How it's tested" },
    ]);
  });

  it('requires the last-checked line on every page except _Sidebar', () => {
    const pages: WikiPage[] = [
      { name: 'Home', text: '# Home' },
      { name: '_Sidebar', text: '- [Home](Home)' },
    ];
    expect(checkWiki(pages, allExist, none)).toEqual([
      { page: 'Home', kind: 'missing-checked-line', detail: 'Last checked against `<sha>` on <date>.' },
    ]);
  });

  it('passes a well-formed process page', () => {
    const pages: WikiPage[] = [{ name: 'Audit-Log', text: processText() }];
    expect(checkWiki(pages, allExist, new Set(['Audit-Log']))).toEqual([]);
  });
});

describe('PROCESS_PAGES', () => {
  it('lists the seven process pages from the spec', () => {
    expect([...PROCESS_PAGES].sort()).toEqual([
      'Audit-Log', 'Building-Build-Sheet-Modules', 'Filling-and-Submitting-a-Build-Sheet',
      'Managing-Users', 'Reviewing-and-Editing-Submissions', 'Sign-In-and-Sessions', 'Submission-PDFs',
    ]);
  });
});
