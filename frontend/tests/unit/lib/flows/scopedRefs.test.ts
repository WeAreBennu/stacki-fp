import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { resolveReference } from '@/lib/flows/scopedRefs';
import { evaluateCondition } from '@/lib/forms/conditionalLogic';
import type { EvaluationContext } from '@/lib/forms/types';

const scope = {
  start: { project: { po: 'PO1' } },
  furnished: {},
  waferPrep: null,
  build: {
    meta: { type: 'bgaFcCob', name: 'B1', dieArrival: 'wafer_prep', dieFrom: 'wafer_prep', glassLids: 'some' },
    modules: { package: { package: { assembly_type: ['wire_bond'] } } },
  },
} as unknown as EvaluationContext['scope'];

const ctx = (extra: Partial<EvaluationContext> = {}): EvaluationContext => ({
  formData: { a: { b: 'legacy' } },
  currentStep: 0,
  ...extra,
});

describe('resolveReference', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it('resolves a two-part reference from formData', () => {
    expect(resolveReference('a.b', ctx())).toBe('legacy');
    expect(warn).not.toHaveBeenCalled();
  });

  it('resolves start.<a>.<b> from the scope', () => {
    expect(resolveReference('start.project.po', ctx({ scope }))).toBe('PO1');
  });

  it('resolves furnished.<a>.<b> from the scope', () => {
    const s = { ...scope, furnished: { x: { y: 'F' } } } as EvaluationContext['scope'];
    expect(resolveReference('furnished.x.y', ctx({ scope: s }))).toBe('F');
  });

  it('resolves waferPrep.<a>.<b> from the scope', () => {
    const s = { ...scope, waferPrep: { x: { y: 'W' } } } as EvaluationContext['scope'];
    expect(resolveReference('waferPrep.x.y', ctx({ scope: s }))).toBe('W');
  });

  it('returns undefined for a waferPrep reference when waferPrep is null', () => {
    expect(resolveReference('waferPrep.a.b', ctx({ scope }))).toBeUndefined();
  });

  it('resolves build.meta.<type|name|dieArrival|dieFrom>', () => {
    expect(resolveReference('build.meta.type', ctx({ scope }))).toBe('bgaFcCob');
    expect(resolveReference('build.meta.name', ctx({ scope }))).toBe('B1');
    expect(resolveReference('build.meta.dieArrival', ctx({ scope }))).toBe('wafer_prep');
    expect(resolveReference('build.meta.dieFrom', ctx({ scope }))).toBe('wafer_prep');
    expect(warn).not.toHaveBeenCalled();
  });

  it('reads glass lids as none where there is no build, as in the module preview', () => {
    expect(resolveReference('build.meta.glassLids', ctx({ scope }))).toBe('some');
    expect(resolveReference('build.meta.glassLids', ctx({}))).toBe('none');
  });

  it('warns and returns undefined for an unknown build.meta key', () => {
    expect(resolveReference('build.meta.colour', ctx({ scope }))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith('Invalid field reference: build.meta.colour');
  });

  it('resolves build.<key>.<step>.<field> from the build modules', () => {
    expect(resolveReference('build.package.package.assembly_type', ctx({ scope })))
      .toEqual(['wire_bond']);
  });

  it('returns undefined for a build module path that is not present', () => {
    expect(resolveReference('build.package.other.assembly_type', ctx({ scope }))).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });

  it('returns undefined without a scope and does not warn for scoped refs', () => {
    expect(resolveReference('start.project.po', ctx())).toBeUndefined();
    expect(resolveReference('build.package.package.assembly_type', ctx())).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns for a one-part reference', () => {
    expect(resolveReference('invalid', ctx({ scope }))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith('Invalid field reference: invalid');
  });

  it('warns for a reference with empty parts', () => {
    expect(resolveReference('.b', ctx({ scope }))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith('Invalid field reference: .b');
  });

  it('warns for a five-part reference', () => {
    expect(resolveReference('a.b.c.d.e', ctx({ scope }))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith('Invalid field reference: a.b.c.d.e');
  });

  it('warns for a scoped section with a wrong part count', () => {
    expect(resolveReference('start.a.b.c', ctx({ scope }))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith('Invalid field reference: start.a.b.c');
  });
});

describe('evaluateCondition with scoped references', () => {
  it('matches a build module field through the scope', () => {
    expect(
      evaluateCondition(
        { field: 'build.package.package.assembly_type', operator: 'contains', value: 'wire_bond' },
        ctx({ scope })
      )
    ).toBe(true);
  });

  it('matches a start section field through the scope', () => {
    expect(
      evaluateCondition(
        { field: 'start.project.po', operator: 'eq', value: 'PO1' },
        ctx({ scope })
      )
    ).toBe(true);
  });

  it('is false when the scoped value is absent', () => {
    expect(
      evaluateCondition(
        { field: 'start.project.po', operator: 'eq', value: 'PO1' },
        ctx()
      )
    ).toBe(false);
  });
});
