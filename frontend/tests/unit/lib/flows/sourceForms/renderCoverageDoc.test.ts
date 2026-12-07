import { describe, expect, it } from 'vitest';
import { coverageBySourceForm, renderCoverageDoc } from '@/lib/flows/sourceForms';
import { MAPPING, MODULES } from './fixtures';

describe('renderCoverageDoc', () => {
  const doc = renderCoverageDoc(coverageBySourceForm(MODULES, MAPPING));

  it('summarises steps, fields and inferred steps per form', () => {
    expect(doc).toContain('| FM015 | Back grinding / wafer prep and dicing build sheet | 2 | 3 | 1 |');
    expect(doc).toContain('| FM046 | Overmold assembly build sheet | 1 | 1 | 0 |');
  });

  it('lists each covering step with its fields, basis and evidence', () => {
    expect(doc).toContain('## FM015: Back grinding / wafer prep and dicing build sheet');
    expect(doc).toContain('| Prep (`prep`) | Grind (`grind`) | 2 | `final`, `initial` | Evidenced | sheet 4 |');
    expect(doc).toContain('| Prep (`prep`) | Dice (`dice`) | 1 | `street` | Inferred | board |');
  });

  it('explains that field level needs the blank PDFs and ends with one newline', () => {
    expect(doc).toContain('## Not yet verified at field level');
    expect(doc).toContain('## Open questions for QP');
    expect(doc.endsWith('\n')).toBe(true);
    expect(doc.endsWith('\n\n')).toBe(false);
  });
});
