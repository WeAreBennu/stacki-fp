import { describe, expect, it } from 'vitest';
import { coverageBySourceForm, formsForModule, mappingGaps } from '@/lib/flows/sourceForms';
import { MAPPING, MODULES } from './fixtures';

describe('formsForModule', () => {
  it('returns the forms any step covers, in form order', () => {
    expect(formsForModule(MAPPING, 'mark')).toEqual(['FM013', 'FM046', 'FM183']);
    expect(formsForModule(MAPPING, 'prep')).toEqual(['FM015']);
  });

  it('returns nothing for an unknown slug', () => {
    expect(formsForModule(MAPPING, 'nope')).toEqual([]);
  });
});

describe('mappingGaps', () => {
  it('finds no gaps when keys match', () => {
    expect(mappingGaps(MODULES, MAPPING)).toEqual({ unmapped: [], stale: [] });
  });

  it('reports module steps the mapping lacks and mapping keys no module has', () => {
    const modules = [MODULES[0], { slug: 'seal', name: 'Seal', steps: [{ id: 'seal', title: 'Seal', fields: [] }] }];
    expect(mappingGaps(modules, MAPPING)).toEqual({ unmapped: ['seal/seal'], stale: ['mark/mark'] });
  });
});

describe('coverageBySourceForm', () => {
  const coverage = coverageBySourceForm(MODULES, MAPPING);

  it('lists all four forms in order with their titles', () => {
    expect(coverage.map((c) => c.form)).toEqual(['FM015', 'FM013', 'FM046', 'FM183']);
    expect(coverage[1].title).toBe('Standard assembly build sheet');
  });

  it('collects the steps and field count per form', () => {
    expect(coverage[0].rows.map((r) => [r.stepId, r.inferred, r.fieldIds])).toEqual([
      ['grind', false, ['final', 'initial']],
      ['dice', true, ['street']],
    ]);
    expect(coverage[0].fieldCount).toBe(3);
    expect(coverage[2].rows).toEqual([{
      moduleSlug: 'mark', moduleName: 'Mark', stepId: 'mark', stepTitle: 'Mark',
      fieldIds: ['type'], evidence: 'sheet 6', inferred: false,
    }]);
  });

  it('skips steps the mapping lacks', () => {
    const empty = coverageBySourceForm(MODULES, {});
    expect(empty.every((c) => c.rows.length === 0 && c.fieldCount === 0)).toBe(true);
  });
});
