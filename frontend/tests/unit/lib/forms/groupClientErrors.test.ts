import { describe, it, expect } from 'vitest';
import { validateGroupFields } from '@/lib/forms/groupValidation';
import { rowErrorsFor, normalizeRows, rowContext, isSharedFromRows, setChildInAllRows, withoutChild, sharedValue } from '@/lib/forms/groupRows';
import type { FormField } from '@/lib/forms/types';

const group = {
  id: 'rows',
  type: 'group',
  label: 'Rows',
  minRows: 2,
  maxRows: 3,
  children: [{ id: 'lot', type: 'text', label: 'Lot', validation: { required: true } }],
} as unknown as FormField;

describe('validateGroupFields', () => {
  it('returns row and count errors for every group field only', () => {
    const errors = validateGroupFields(
      [group, { id: 'x', type: 'text', label: 'X' } as unknown as FormField],
      { rows: [{ lot: '' }] }
    );
    expect(errors).toEqual({ rows: 'Rows needs at least 2 rows' });
  });

  it('keys child errors by row index for the renderer', () => {
    // The empty second row is dropped, so only one row counts toward minRows.
    const errors = validateGroupFields([group], { rows: [{ lot: 'A' }, { lot: '' }] });
    expect(errors).toEqual({ rows: 'Rows needs at least 2 rows' });
    const withBlank = validateGroupFields([group], { rows: [{ lot: 'A' }, { lot: 'B' }, { lot: '' , note: 1 }] });
    expect(withBlank['rows[2].lot']).toBe('Lot is required');
  });
});

describe('rowErrorsFor', () => {
  it('extracts the row-relative errors of one field', () => {
    const errors = { rows: 'too few', 'rows[0].lot': 'Lot is required', 'other[0].lot': 'x', top: 'y' };
    expect(rowErrorsFor(errors, 'rows')).toEqual({ '[0].lot': 'Lot is required' });
  });
});

describe('groupRows helpers', () => {
  it('pads rows to max(1, minRows) and copies stored rows', () => {
    const rows = normalizeRows(group, [{ lot: 'A' }]);
    expect(rows).toEqual([{ lot: 'A' }, {}]);
    expect(normalizeRows({ ...group, minRows: 0 } as FormField, undefined)).toEqual([{}]);
    expect(normalizeRows(group, [null])).toEqual([{}, {}]);
  });

  it('exposes the row as "row" in the evaluation context', () => {
    const ctx = rowContext({ formData: { s: {} }, currentStep: 1 }, { lot: 'A' });
    expect(ctx.formData).toEqual({ s: {}, row: { lot: 'A' } });
    expect(ctx.currentStep).toBe(1);
  });

  it('reads shared state from rows and writes a shared child to all rows', () => {
    expect(isSharedFromRows([{ lot: 'A' }, { lot: 'A' }], 'lot')).toBe(true);
    expect(isSharedFromRows([{ lot: 'A' }], 'lot')).toBe(false);
    expect(isSharedFromRows([{ lot: '' }, { lot: '' }], 'lot')).toBe(false);
    expect(isSharedFromRows([{ lot: 'A' }, { lot: 'B' }], 'lot')).toBe(false);
    expect(setChildInAllRows([{ lot: 'A' }, {}], 'lot', 'X')).toEqual([{ lot: 'X' }, { lot: 'X' }]);
    expect(sharedValue([{ lot: 'A' }], 'lot')).toBe('A');
    expect(sharedValue([], 'lot')).toBeUndefined();
  });

  it('removes a waived child from every row', () => {
    expect(withoutChild([{ lot: 'A', qty: 1 }, { lot: 'B' }], 'lot')).toEqual([{ qty: 1 }, {}]);
  });
});
