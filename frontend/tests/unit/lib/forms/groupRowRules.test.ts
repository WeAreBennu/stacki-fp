import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { validateGroupFields } from '@/lib/forms/groupRules';
import { createFormSchemaInput } from '@/lib/forms/validation';
import type { FormField, FormSchema } from '@/lib/forms/types';

const rule = (kind: 'anyRow' | 'allRows', operator: string, value: unknown, message?: string) => ({
  aggregate: { kind, child: 'size' },
  operator,
  value,
  ...(message ? { message } : {}),
});

const group = (rows: unknown[]) =>
  ({
    id: 'rows',
    type: 'group',
    label: 'Wafers',
    children: [{ id: 'size', type: 'text', label: 'Size' }],
    validation: { rows },
  }) as unknown as FormField;

const schemaWith = (field: FormField) =>
  ({ id: 'f', steps: [{ id: 's', title: 'S', fields: [field] }] }) as unknown as FormSchema;

describe('validation.rows on submit', () => {
  it('requires at least one row to match an anyRow rule, keyed on the group', () => {
    const f = group([rule('anyRow', 'eq', '6', 'Need a 6 inch wafer')]);
    const bad = validateSubmission(schemaWith(f), { s: { rows: [{ size: '4' }] } });
    expect(bad.errors['s.rows']).toBe('Need a 6 inch wafer');
    const good = validateSubmission(schemaWith(f), { s: { rows: [{ size: '4' }, { size: '6' }] } });
    expect(good.valid).toBe(true);
  });

  it('requires every non-empty row to match an allRows rule', () => {
    const f = group([rule('allRows', 'eq', '6')]);
    const bad = validateSubmission(schemaWith(f), { s: { rows: [{ size: '6' }, { size: '4' }] } });
    expect(bad.errors['s.rows']).toMatch(/does not meet its row rule/);
    const good = validateSubmission(schemaWith(f), { s: { rows: [{ size: '6' }, {}] } });
    expect(good.valid).toBe(true);
  });

  it('fails the rule when there are no rows to test', () => {
    const f = group([rule('allRows', 'eq', '6')]);
    const r = validateSubmission(schemaWith(f), { s: { rows: [] } });
    expect(r.errors['s.rows']).toBeDefined();
  });
});

describe('validation.rows next to sumOf', () => {
  it('keeps the sumOf message when both fail', () => {
    const f = {
      ...group([rule('anyRow', 'eq', '6', 'Need a 6')]),
      children: [
        { id: 'size', type: 'text', label: 'Size' },
        { id: 'qty', type: 'number', label: 'Qty' },
      ],
      validation: { sumOf: { child: 'qty', equalsField: 'total' }, rows: [rule('anyRow', 'eq', '6', 'Need a 6')] },
    } as unknown as FormField;
    expect(validateGroupFields([f], { rows: [{ size: '4', qty: 1 }], total: 2 })).toEqual({
      rows: 'Wafers must add up to total',
    });
    expect(validateGroupFields([f], { rows: [{ size: '4', qty: 2 }], total: 2 })).toEqual({ rows: 'Need a 6' });
  });
});

describe('validation.rows on the client', () => {
  it('uses the default message for an empty one', () => {
    const f = group([rule('anyRow', 'eq', '6', '')]);
    expect(validateGroupFields([f], { rows: [{ size: '4' }] })).toEqual({ rows: 'Wafers does not meet its row rule' });
  });

  it('reports the same key and message', () => {
    const f = group([rule('anyRow', 'eq', '6', 'Need a 6 inch wafer')]);
    expect(validateGroupFields([f], { rows: [{ size: '4' }] })).toEqual({ rows: 'Need a 6 inch wafer' });
    expect(validateGroupFields([f], { rows: [{ size: '6' }] })).toEqual({});
  });
});

describe('validation.rows schema', () => {
  const build = (rows: unknown) =>
    createFormSchemaInput.safeParse({
      name: 'F',
      steps: [{ id: 's', title: 'S', fields: [group(rows as unknown[])] }],
    });

  it('accepts anyRow and allRows rules and rejects sumOf or unknown kinds', () => {
    expect(build([rule('anyRow', 'eq', '6')]).success).toBe(true);
    expect(build([rule('allRows', 'neq', '6')]).success).toBe(true);
    expect(build([{ aggregate: { kind: 'sumOf', child: 'size' }, operator: 'eq', value: 1 }]).success).toBe(false);
    expect(build([{ aggregate: { kind: 'median', child: 'size' }, operator: 'eq', value: 1 }]).success).toBe(false);
    expect(build([{ aggregate: { kind: 'anyRow', child: '' }, operator: 'eq', value: 1 }]).success).toBe(false);
  });

  it('keeps the message on the stored rule', () => {
    const parsed = build([rule('anyRow', 'eq', '6', 'Need a 6')]);
    expect(parsed.success && (parsed.data.steps[0].fields[0] as any).validation.rows[0].message).toBe('Need a 6');
  });
});
