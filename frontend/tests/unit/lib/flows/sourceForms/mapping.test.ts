// The source form mapping must name every build sheet module step and nothing
// else, and the combined sheet must cover each of QP's four paper forms.
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { coverageBySourceForm, formsForModule, mappingGaps, SOURCE_FORMS, SOURCE_FORMS_BY_STEP } from '@/lib/flows/sourceForms';

describe('SOURCE_FORMS_BY_STEP', () => {
  it('maps every module step and has no stale keys', () => {
    expect(mappingGaps(BUILD_SHEET_MODULES, SOURCE_FORMS_BY_STEP)).toEqual({ unmapped: [], stale: [] });
  });

  it('maps every module the flow uses', () => {
    expect(moduleSlugsOf(BUILD_SHEET_FLOW).filter((slug) => !(slug in SOURCE_FORMS_BY_STEP))).toEqual([]);
  });

  it('maps every step the flow guards', () => {
    const missing = BUILD_SHEET_FLOW.guarded.filter((g) => !SOURCE_FORMS_BY_STEP[g.module]?.[g.stepId]);
    expect(missing).toEqual([]);
  });

  it('gives every step at least one source form and evidence', () => {
    const sources = Object.values(SOURCE_FORMS_BY_STEP).flatMap((steps) => Object.values(steps).flat());
    const sourceless = Object.entries(SOURCE_FORMS_BY_STEP).flatMap(([slug, steps]) =>
      Object.entries(steps).filter(([, claims]) => claims.length === 0).map(([id]) => `${slug}/${id}`),
    );
    expect(sourceless).toEqual([]);
    expect(sources.filter((s) => s.forms.length === 0 || s.evidence === '')).toEqual([]);
  });

  it.each(SOURCE_FORMS)('covers %s with evidenced module steps that hold fields', (form) => {
    const coverage = coverageBySourceForm(BUILD_SHEET_MODULES, SOURCE_FORMS_BY_STEP).find((c) => c.form === form);
    const evidenced = coverage?.rows.filter((r) => !r.inferred && r.fieldIds.length > 0) ?? [];
    expect(evidenced.length).toBeGreaterThan(0);
  });

  it('puts wafer prep on FM015 only and each build type package on its own form', () => {
    expect(formsForModule(SOURCE_FORMS_BY_STEP, 'wafer-prep')).toEqual(['FM015']);
    expect(formsForModule(SOURCE_FORMS_BY_STEP, 'standard-package')).toEqual(['FM013']);
    expect(formsForModule(SOURCE_FORMS_BY_STEP, 'overmold-package')).toEqual(['FM046']);
    expect(formsForModule(SOURCE_FORMS_BY_STEP, 'bga-package')).toEqual(['FM183']);
    expect(formsForModule(SOURCE_FORMS_BY_STEP, 'marking')).toEqual(['FM013', 'FM046', 'FM183']);
  });
});
