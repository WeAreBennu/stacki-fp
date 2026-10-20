import { describe, it, expect } from 'vitest';
import { validateDraftData } from '@/lib/forms/submissionValidation';
import type { FormSchema } from '@/lib/forms/types';

const schema = {
  id: 'f',
  steps: [
    {
      id: 'wafers',
      title: 'Wafers',
      fields: [
        {
          id: 'rows',
          type: 'group',
          label: 'Wafer rows',
          minRows: 2,
          maxRows: 3,
          children: [
            { id: 'lot', type: 'text', label: 'Lot', validation: { required: true } },
            {
              id: 'size',
              type: 'select',
              label: 'Size',
              options: [{ label: '4 in', value: '4' }, { label: '6 in', value: '6' }],
            },
            {
              id: 'thickness',
              type: 'unit',
              label: 'Thickness',
              units: [{ label: 'mm', value: 'mm' }, { label: 'um', value: 'um' }],
            },
          ],
        },
      ],
    },
  ],
} as unknown as FormSchema;

describe('validateDraftData for group fields', () => {
  it('accepts incomplete rows and does not apply minRows or required', () => {
    const r = validateDraftData(schema, { wafers: { rows: [{ lot: '', size: '4' }] } });
    expect(r.valid).toBe(true);
  });

  it('keeps empty rows so the UI can restore them', () => {
    const r = validateDraftData(schema, { wafers: { rows: [{ lot: '' }, { lot: 'A' }] } });
    expect(r.valid).toBe(true);
  });

  it('rejects a group value that is not an array', () => {
    const r = validateDraftData(schema, { wafers: { rows: { lot: 'A' } } });
    expect(r.errors['wafers.rows']).toMatch(/must be a list of rows/);
  });

  it('rejects more rows than maxRows', () => {
    const rows = [{ lot: 'A' }, { lot: 'B' }, { lot: 'C' }, { lot: 'D' }];
    const r = validateDraftData(schema, { wafers: { rows } });
    expect(r.errors['wafers.rows']).toMatch(/at most 3 rows/);
  });

  it('rejects a row that is not an object', () => {
    const r = validateDraftData(schema, { wafers: { rows: ['A'] } });
    expect(r.errors['wafers.rows[0]']).toBeDefined();
  });

  it('rejects an unknown child id inside a row', () => {
    const r = validateDraftData(schema, { wafers: { rows: [{ lot: 'A', bogus: 1 }] } });
    expect(r.errors['wafers.rows[0].bogus']).toMatch(/Unknown field/);
  });

  it('rejects an option that is not allowed in a row', () => {
    const r = validateDraftData(schema, { wafers: { rows: [{ lot: 'A', size: '8' }] } });
    expect(r.errors['wafers.rows[0].size']).toBe('Size has an invalid value');
  });

  it('rejects a unit that is not allowed in a row', () => {
    const r = validateDraftData(schema, { wafers: { rows: [{ lot: 'A', thickness: { value: 2, unit: 'cm' } }] } });
    expect(r.errors['wafers.rows[0].thickness']).toBe('Thickness has an invalid value');
  });

  it('accepts an allowed unit inside a row', () => {
    const r = validateDraftData(schema, { wafers: { rows: [{ lot: 'A', thickness: { value: 2, unit: 'mm' } }] } });
    expect(r.valid).toBe(true);
  });

  it('accepts a missing group value in a draft', () => {
    expect(validateDraftData(schema, { wafers: {} }).valid).toBe(true);
  });
});
