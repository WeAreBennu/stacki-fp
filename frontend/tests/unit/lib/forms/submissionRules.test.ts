import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { FormSchema } from '@/lib/forms/types';

const units = [{ label: 'um', value: 'um' }];
const rules: FieldRule[] = [
  { id: 'min', field: 'street', operator: 'gte', right: { value: 45, unit: 'um' }, severity: 'error', message: 'At least 45 um' },
  { id: 'max', field: 'street', operator: 'lte', right: { value: 100, unit: 'um' }, severity: 'error', message: 'At most 100 um' },
  { id: 'swap', field: 'final', operator: 'lt', right: { ref: 'b.index' }, severity: 'warning', message: 'Swapped?' },
];
const schema = (hideB = false) =>
  ({
    id: 'f',
    steps: [
      { id: 'a', title: 'A', fields: [{ id: 'street', type: 'unit', label: 'Street', units }], rules: rules.slice(0, 2) },
      {
        id: 'b', title: 'B', ...(hideB ? { showIf: [{ field: 'a.street', operator: 'eq', value: 'never' }] } : {}),
        fields: [
          { id: 'final', type: 'unit', label: 'Final', units },
          { id: 'index', type: 'unit', label: 'Index', units, calculate: { formula: 'b.final * 2', dependencies: [], unit: 'um' } },
        ],
        rules: [rules[2]],
      },
    ],
  }) as unknown as FormSchema;
const um = (value: number) => ({ value, unit: 'um' });

describe('validateSubmission with rules', () => {
  it('rejects a failing error rule with its message, first rule first', () => {
    const result = validateSubmission(schema(), { a: { street: um(10) }, b: { final: um(1) } });
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual({ 'a.street': 'At least 45 um' });
  });

  it('keeps a field error over a rule error on the same field', () => {
    const result = validateSubmission(schema(), { a: { street: { value: 'x', unit: 'um' } }, b: { final: um(1) } });
    expect(result.errors['a.street']).not.toBe('At least 45 um');
  });

  it('returns warnings apart, reading the recomputed calculated field', () => {
    // index is recalculated as final * 2 whatever the client sent, so the rule holds.
    const ok = validateSubmission(schema(), { a: { street: um(50) }, b: { final: um(10), index: um(1) } });
    expect(ok.valid).toBe(true);
    expect(ok.warnings).toEqual([]);
    const negative = validateSubmission(schema(), { a: { street: um(50) }, b: { final: um(-10) } });
    expect(negative.valid).toBe(true);
    expect(negative.warnings).toEqual([{ ruleId: 'swap', key: 'b.final', severity: 'warning', message: 'Swapped?' }]);
  });

  it('skips rules of a hidden step', () => {
    const result = validateSubmission(schema(true), { a: { street: um(50) }, b: { final: um(-10) } });
    expect(result.warnings).toEqual([]);
  });

  it('reports only the first failing error rule on a field', () => {
    const twoMins = { ...schema(), steps: [{ ...schema().steps[0], rules: [rules[0], { ...rules[0], id: 'min2', message: 'Second' }] }] } as FormSchema;
    expect(validateSubmission(twoMins, { a: { street: um(10) } }).errors).toEqual({ 'a.street': 'At least 45 um' });
  });

  it('lets a review rule through, listed with the warnings', () => {
    const review = { ...schema(), steps: [{ ...schema().steps[0], rules: [{ ...rules[0], severity: 'review' as const }] }] } as FormSchema;
    const result = validateSubmission(review, { a: { street: um(10) } });
    expect(result.valid).toBe(true);
    expect(result.warnings).toEqual([{ ruleId: 'min', key: 'a.street', severity: 'review', message: 'At least 45 um' }]);
  });
});
