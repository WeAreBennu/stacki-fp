// docs/source-form-coverage.md is generated (bun scripts/source-form-coverage.ts
// in frontend/). It must match the generator, so it cannot drift from the
// mapping or the module seeds.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { coverageBySourceForm, renderCoverageDoc, SOURCE_FORMS_BY_STEP } from '@/lib/flows/sourceForms';

const committed = readFileSync(resolve(import.meta.dirname, '../../../../../../docs/source-form-coverage.md'), 'utf8');

describe('docs/source-form-coverage.md', () => {
  it('matches the generator output (run bun scripts/source-form-coverage.ts to update)', () => {
    const generated = renderCoverageDoc(coverageBySourceForm(BUILD_SHEET_MODULES, SOURCE_FORMS_BY_STEP));
    expect(committed.replace(/\r\n/g, '\n')).toBe(generated);
  });
});
