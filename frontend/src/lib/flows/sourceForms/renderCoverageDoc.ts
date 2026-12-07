import type { CoverageRow, FormCoverage } from './coverageBySourceForm';
import { DOC_FIELD_LEVEL, DOC_INTRO, DOC_OPEN_QUESTIONS } from './coverageDocNotes';

function countInferred(rows: readonly CoverageRow[]): number {
  return rows.filter((r) => r.inferred).length;
}

function summaryTable(coverage: readonly FormCoverage[]): string[] {
  return [
    '## Summary',
    '',
    '| Form | Title | Module steps | Fields | Inferred steps |',
    '|---|---|---|---|---|',
    ...coverage.map((c) => `| ${c.form} | ${c.title} | ${c.rows.length} | ${c.fieldCount} | ${countInferred(c.rows)} |`),
  ];
}

function rowLine(r: CoverageRow): string {
  const basis = r.inferred ? 'Inferred' : 'Evidenced';
  const fields = r.fieldIds.map((id) => `\`${id}\``).join(', ');
  return `| ${r.moduleName} (\`${r.moduleSlug}\`) | ${r.stepTitle} (\`${r.stepId}\`) | ${r.fieldIds.length} | ${fields} | ${basis} | ${r.evidence} |`;
}

function formSection(c: FormCoverage): string[] {
  return [
    `## ${c.form}: ${c.title}`,
    '',
    `${c.rows.length} module steps, ${c.fieldCount} fields, ${countInferred(c.rows)} steps inferred.`,
    '',
    '| Module | Step | Fields | Field ids | Basis | Evidence |',
    '|---|---|---|---|---|---|',
    ...c.rows.map(rowLine),
  ];
}

// The Markdown of docs/source-form-coverage.md for the given coverage.
export function renderCoverageDoc(coverage: readonly FormCoverage[]): string {
  const sections = [DOC_INTRO, summaryTable(coverage), ...coverage.map(formSection), DOC_FIELD_LEVEL, DOC_OPEN_QUESTIONS];
  return `${sections.map((lines) => lines.join('\n')).join('\n\n')}\n`;
}
