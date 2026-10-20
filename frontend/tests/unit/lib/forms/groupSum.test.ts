import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { validateGroupSum, validateGroupFields } from '@/lib/forms/groupRules';
import { createFormSchemaInput } from '@/lib/forms/validation';
import type { FormField, FormSchema } from '@/lib/forms/types';

const seal = {
  id: 'seal_lots',
  type: 'group',
  label: 'Seal lots',
  validation: { sumOf: { child: 'qty', equalsField: 'total_qty' } },
  children: [
    { id: 'method', type: 'text', label: 'Method' },
    { id: 'qty', type: 'number', label: 'Quantity' },
  ],
} as unknown as FormField;

const schema = {
  id: 'f',
  steps: [{ id: 'seal', title: 'Seal', fields: [seal, { id: 'total_qty', type: 'number', label: 'Total quantity' }] }],
} as unknown as FormSchema;

describe('validation.sumOf on submit', () => {
  it('passes when the children add up to the referenced field', () => {
    const r = validateSubmission(schema, {
      seal: { seal_lots: [{ method: 'A', qty: 3 }, { method: 'B', qty: 2 }], total_qty: 5 },
    });
    expect(r.valid).toBe(true);
  });

  it('fails when the sum differs from the referenced field', () => {
    const r = validateSubmission(schema, {
      seal: { seal_lots: [{ method: 'A', qty: 3 }], total_qty: 5 },
    });
    expect(r.errors['seal.seal_lots']).toBe('Seal lots must add up to total_qty');
  });

  it('fails when the referenced field is empty', () => {
    const r = validateSubmission(schema, { seal: { seal_lots: [{ method: 'A', qty: 3 }] } });
    expect(r.errors['seal.seal_lots']).toBeDefined();
  });

  it('ignores empty rows and non-numeric quantities when summing', () => {
    const r = validateSubmission(schema, {
      seal: { seal_lots: [{ method: 'A', qty: 3 }, {}, { method: 'B', qty: 'x' }], total_qty: 3 },
    });
    expect(r.valid).toBe(true);
  });
});

describe('validation.sumOf on the client', () => {
  it('reports the same error key as the server', () => {
    const errors = validateGroupFields([seal], { seal_lots: [{ qty: 1 }], total_qty: 2 });
    expect(errors['seal_lots']).toBe('Seal lots must add up to total_qty');
  });

  it('does nothing for a group without sumOf', () => {
    const errors: Record<string, string> = {};
    validateGroupSum({ ...seal, validation: undefined } as unknown as FormField, [{ qty: 1 }], 'k', errors, {});
    expect(errors).toEqual({});
  });
});

describe('validation.sumOf schema', () => {
  it('accepts sumOf on a group and rejects a sumOf without equalsField', () => {
    const base = (validation: unknown) =>
      createFormSchemaInput.safeParse({
        name: 'F',
        steps: [{ id: 's', title: 'S', fields: [{ id: 'total_qty', type: 'number', label: 'Total' }, { ...seal, validation }] }],
      });
    expect(base({ sumOf: { child: 'qty', equalsField: 'total_qty' } }).success).toBe(true);
    expect(base({ sumOf: { child: 'qty' } }).success).toBe(false);
  });
});
