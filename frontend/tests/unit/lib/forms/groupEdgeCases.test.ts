import { describe, it, expect, vi, afterEach } from 'vitest';
import { evaluateOperator } from '@/lib/forms/operators';
import { calculateFieldValue, evaluateCondition, evaluateConditions } from '@/lib/forms/conditionalLogic';
import { evaluateGroupCondition } from '@/lib/forms/groupConditions';
import { validateToggleState } from '@/lib/forms/groupToggles';
import { validateDraftGroup } from '@/lib/forms/groupValidation';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { createFormSchemaInput } from '@/lib/forms/validation';
import type { FormField, FormSchema, GroupCondition } from '@/lib/forms/types';

const context = { formData: { s: { rows: [{ q: 1 }] } }, currentStep: 0 };

afterEach(() => vi.restoreAllMocks());

describe('comparison operators', () => {
  it('contains only matches strings', () => {
    expect(evaluateOperator('abc', 'contains', 'b')).toBe(true);
    expect(evaluateOperator(12, 'contains', '1')).toBe(false);
  });

  it('warns and fails on an unknown operator', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(evaluateOperator('a', 'near' as never, 'a')).toBe(false);
    expect(warn).toHaveBeenCalledWith('Unknown operator: near');
  });
});

describe('conditions and calculations', () => {
  it('fails a field condition with a reference that is not step.field', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(evaluateCondition({ field: 'nodot', operator: 'eq', value: 1 }, context)).toBe(false);
    expect(warn).toHaveBeenCalledWith('Invalid field reference: nodot');
  });

  it('treats an empty list of conditions as always shown', () => {
    expect(evaluateConditions([], context)).toBe(true);
  });

  it('returns null for a missing dependency or an unsafe formula', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(calculateFieldValue('s.a + 1', ['s.a'], context)).toBeNull();
    expect(calculateFieldValue('s.a + x', ['s.a'], { formData: { s: { a: 2 } }, currentStep: 0 })).toBeNull();
    expect(error).toHaveBeenCalledWith('Formula evaluation error:', expect.any(Error));
  });
});

describe('row aggregate conditions', () => {
  const condition = (field: string, kind: string): GroupCondition =>
    ({ field, aggregate: { kind, child: 'q' }, operator: 'eq', value: 1 }) as GroupCondition;

  it('fails for a reference that is not step.group, and for an unknown aggregate', () => {
    expect(evaluateGroupCondition(condition('rows', 'anyRow'), context)).toBe(false);
    expect(evaluateGroupCondition(condition('s.rows', 'median'), context)).toBe(false);
    expect(evaluateGroupCondition(condition('s.rows', 'anyRow'), context)).toBe(true);
  });
});

describe('groups without toggles or children', () => {
  const bare = { id: 'rows', type: 'group', label: 'Rows' } as FormField;

  it('treats every recorded toggle of a group without toggles as unknown', () => {
    const errors: Record<string, string> = {};
    validateToggleState(bare, { same: true }, 'k', errors);
    expect(errors).toEqual({ 'k.same': 'Unknown field: k.same' });
  });

  it('treats every drafted child of a group without children as unknown', () => {
    const errors: Record<string, string> = {};
    validateDraftGroup(bare, [{ lot: 'A' }], 'k', errors);
    expect(errors).toEqual({ 'k[0].lot': 'Unknown field: k[0].lot' });
  });

  it('reports a toggle on a group that has no children when saving the form', () => {
    const r = createFormSchemaInput.safeParse({
      name: 'F',
      steps: [{ id: 's', title: 'S', fields: [{ ...bare, rowToggles: [{ id: 't', label: 'T', childId: 'lot', mode: 'waive' }] }] }],
    });
    expect(r.success ? [] : r.error.issues.map((i) => i.message)).toEqual([
      'A group needs at least one child field',
      'Row toggle "T" uses a child field that does not exist: lot',
    ]);
  });
});

describe('submission edge cases', () => {
  const schema = {
    id: 'f',
    steps: [
      {
        id: 's',
        title: 'S',
        fields: [
          { id: 'rows', type: 'group', label: 'Rows', children: [{ id: 'lot', type: 'text', label: 'Lot' }] },
          { id: 'total', type: 'number', label: 'Total', calculate: { formula: 's.missing * 2', dependencies: ['s.missing'] } },
        ],
      },
    ],
  } as unknown as FormSchema;

  it('accepts a step that was not posted, keeps a calculated field it cannot compute, and skips a null step', () => {
    const r = validateSubmission(schema, { other: null } as never);
    expect(r.errors).toEqual({});
    expect(r.data.s).toEqual({ rows: [] });
  });
});
