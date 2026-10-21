import { describe, it, expect } from 'vitest';
import { validateSubmission, validateDraftData } from '@/lib/forms/submissionValidation';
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
          minRows: 1,
          maxRows: 5,
          rowToggles: [
            { id: 'same', label: 'Lot number is the same for all wafers', childId: 'lot', mode: 'shared' },
            { id: 'nowafer', label: 'Waive wafer ID', childId: 'wafer', mode: 'waive' },
          ],
          children: [
            { id: 'lot', type: 'text', label: 'Lot', validation: { required: true } },
            { id: 'wafer', type: 'text', label: 'Wafer ID', validation: { required: true } },
          ],
        },
      ],
    },
  ],
} as unknown as FormSchema;

const toggles = (state: unknown) => ({ 'rows__toggles': state });

describe('group toggle state on submit', () => {
  it('does not require a waived child', () => {
    const r = validateSubmission(schema, {
      wafers: { rows: [{ lot: 'A' }], ...toggles({ nowafer: true }) },
    });
    expect(r.valid).toBe(true);
    expect(r.data.wafers.rows).toEqual([{ lot: 'A' }]);
  });

  it('drops a waived child value that was posted anyway', () => {
    const r = validateSubmission(schema, {
      wafers: { rows: [{ lot: 'A', wafer: 'W1' }], ...toggles({ nowafer: true }) },
    });
    expect(r.data.wafers.rows).toEqual([{ lot: 'A' }]);
  });

  it('requires the waived child when the waive toggle is off', () => {
    const r = validateSubmission(schema, {
      wafers: { rows: [{ lot: 'A' }], ...toggles({ nowafer: false }) },
    });
    expect(r.errors['wafers.rows[0].wafer']).toBe('Wafer ID is required');
  });

  it('checks the shared value once, not once per row', () => {
    const r = validateSubmission(schema, {
      wafers: { rows: [{ wafer: 'W1' }, { wafer: 'W2' }], ...toggles({ same: true }) },
    });
    expect(r.errors['wafers.rows[shared].lot']).toBe('Lot is required');
    expect(r.errors['wafers.rows[0].lot']).toBeUndefined();
    expect(r.errors['wafers.rows[1].lot']).toBeUndefined();
  });

  it('accepts a shared value present once', () => {
    const r = validateSubmission(schema, {
      wafers: { rows: [{ lot: 'L', wafer: 'W1' }, { lot: 'L', wafer: 'W2' }], ...toggles({ same: true }) },
    });
    expect(r.valid).toBe(true);
  });

  it('rejects unknown toggle ids and non-boolean values', () => {
    const unknown = validateSubmission(schema, {
      wafers: { rows: [{ lot: 'A', wafer: 'W' }], ...toggles({ bogus: true }) },
    });
    expect(unknown.errors['wafers.rows__toggles.bogus']).toMatch(/Unknown/);
    const notBool = validateSubmission(schema, {
      wafers: { rows: [{ lot: 'A', wafer: 'W' }], ...toggles({ same: 'yes' }) },
    });
    expect(notBool.errors['wafers.rows__toggles.same']).toMatch(/true or false/);
  });

  it('rejects a toggle state that is not an object', () => {
    const r = validateSubmission(schema, { wafers: { rows: [{ lot: 'A', wafer: 'W' }], ...toggles(['same']) } });
    expect(r.errors['wafers.rows__toggles']).toMatch(/invalid toggle state/);
  });

  it('rejects a toggle key on a field that is not a group', () => {
    const plain = {
      id: 'f',
      steps: [{ id: 's', title: 'S', fields: [{ id: 'a', type: 'text', label: 'A' }] }],
    } as unknown as FormSchema;
    const r = validateSubmission(plain, { s: { a: 'x', a__toggles: { same: true } } });
    expect(r.errors['s.a__toggles']).toMatch(/Unknown field/);
  });
});

describe('group toggle state in drafts', () => {
  it('accepts a valid toggle state and rejects unknown ids', () => {
    expect(validateDraftData(schema, { wafers: { rows: [], ...toggles({ nowafer: true }) } }).valid).toBe(true);
    const bad = validateDraftData(schema, { wafers: { rows: [], ...toggles({ nope: true }) } });
    expect(bad.errors['wafers.rows__toggles.nope']).toMatch(/Unknown/);
  });
});
