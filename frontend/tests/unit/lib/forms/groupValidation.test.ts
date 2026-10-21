import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import type { FormSchema } from '@/lib/forms/types';

const group = (overrides: Record<string, unknown> = {}) => ({
  id: 'rows',
  type: 'group',
  label: 'Wafer rows',
  minRows: 1,
  children: [
    { id: 'lot', type: 'text', label: 'Lot', validation: { required: true } },
    { id: 'qty', type: 'number', label: 'Qty', validation: { min: 1 } },
  ],
  ...overrides,
});

const schemaWith = (field: Record<string, unknown>) =>
  ({
    id: 'f',
    steps: [{ id: 'wafers', title: 'Wafers', fields: [field] }],
  }) as unknown as FormSchema;

describe('validateSubmission for group fields', () => {
  it('rejects fewer rows than minRows', () => {
    const r = validateSubmission(schemaWith(group({ minRows: 2 })), { wafers: { rows: [{ lot: 'A', qty: 1 }] } });
    expect(r.valid).toBe(false);
    expect(r.errors['wafers.rows']).toMatch(/at least 2/);
  });

  it('rejects more rows than maxRows, and defaults maxRows to 25', () => {
    const tooMany = Array.from({ length: 26 }, () => ({ lot: 'A', qty: 1 }));
    const explicit = validateSubmission(schemaWith(group({ maxRows: 2 })), {
      wafers: { rows: [{ lot: 'A', qty: 1 }, { lot: 'B', qty: 1 }, { lot: 'C', qty: 1 }] },
    });
    expect(explicit.errors['wafers.rows']).toMatch(/at most 2/);
    const defaulted = validateSubmission(schemaWith(group()), { wafers: { rows: tooMany } });
    expect(defaulted.errors['wafers.rows']).toMatch(/at most 25/);
  });

  it('validates child rules per row with row-indexed keys', () => {
    const r = validateSubmission(schemaWith(group()), {
      wafers: { rows: [{ lot: 'A', qty: 1 }, { lot: '', qty: 0 }] },
    });
    expect(r.errors['wafers.rows[1].lot']).toBeDefined();
    expect(r.errors['wafers.rows[1].qty']).toBeDefined();
    expect(r.errors['wafers.rows[0].lot']).toBeUndefined();
  });

  it('strips empty rows from the stored data', () => {
    const r = validateSubmission(schemaWith(group()), {
      wafers: { rows: [{ lot: 'A', qty: 1 }, { lot: '', qty: '' }, { lot: null, qty: undefined }] },
    });
    expect(r.data.wafers.rows).toEqual([{ lot: 'A', qty: 1 }]);
  });

  it('does not count empty rows toward minRows', () => {
    const r = validateSubmission(schemaWith(group({ minRows: 1 })), {
      wafers: { rows: [{ lot: '', qty: '' }] },
    });
    expect(r.valid).toBe(false);
    expect(r.errors['wafers.rows']).toMatch(/at least 1/);
  });

  it('accepts a valid group with rows in range', () => {
    const r = validateSubmission(schemaWith(group({ minRows: 1, maxRows: 3 })), {
      wafers: { rows: [{ lot: 'A', qty: 1 }, { lot: 'B', qty: 2 }] },
    });
    expect(r.valid).toBe(true);
    expect(r.data.wafers.rows).toHaveLength(2);
  });

  it('treats a missing group value as zero rows', () => {
    const r = validateSubmission(schemaWith(group()), { wafers: {} });
    expect(r.errors['wafers.rows']).toMatch(/at least 1/);
  });
});
