import { describe, it, expect } from 'vitest';
import { isRowEmpty, stripEmptyRows, groupLimits, validateGroupRows, DEFAULT_MAX_ROWS } from '@/lib/forms/groupValidation';
import type { FormField } from '@/lib/forms/types';

const field = (overrides: Partial<FormField> = {}) =>
  ({
    id: 'rows',
    type: 'group',
    label: 'Rows',
    children: [{ id: 'lot', type: 'text', label: 'Lot', validation: { required: true } }],
    ...overrides,
  }) as unknown as FormField;

describe('groupValidation helpers', () => {
  it('treats non-object rows as empty', () => {
    expect(isRowEmpty(null)).toBe(true);
    expect(isRowEmpty('text')).toBe(true);
    expect(isRowEmpty({ a: '', b: null })).toBe(true);
    expect(isRowEmpty({ a: 0 })).toBe(false);
  });

  it('strips empty rows and returns no rows for a non-array value', () => {
    expect(stripEmptyRows(undefined)).toEqual([]);
    expect(stripEmptyRows({ lot: 'A' })).toEqual([]);
    expect(stripEmptyRows([{ lot: '' }, { lot: 'A' }])).toEqual([{ lot: 'A' }]);
  });

  it('defaults the row limits to 0 and 25', () => {
    expect(groupLimits(field())).toEqual({ min: 0, max: DEFAULT_MAX_ROWS });
    expect(groupLimits(field({ minRows: 2, maxRows: 4 }))).toEqual({ min: 2, max: 4 });
  });

  it('accepts a group with no children configured (no child errors)', () => {
    const errors: Record<string, string> = {};
    const bare = { id: 'rows', type: 'group', label: 'Rows' } as unknown as FormField;
    expect(validateGroupRows(bare, [{ lot: 'A' }], 'w.rows', errors)).toEqual([{ lot: 'A' }]);
    expect(errors).toEqual({});
  });

  it('uses the singular wording for a one-row minimum', () => {
    const errors: Record<string, string> = {};
    validateGroupRows(field({ minRows: 1 }), [], 'w.rows', errors);
    expect(errors['w.rows']).toBe('Rows needs at least 1 row');
  });

  it('returns the non-empty rows and reports child errors by row index', () => {
    const errors: Record<string, string> = {};
    const rows = validateGroupRows(field(), [{ lot: 'A' }, { lot: '' }, { lot: 'B' }], 'w.rows', errors);
    expect(rows).toEqual([{ lot: 'A' }, { lot: 'B' }]);
    expect(errors).toEqual({});
  });

  it('keys child errors by the stripped row position', () => {
    const errors: Record<string, string> = {};
    // The first row is fully empty and dropped, so "A" becomes index 0 and
    // the row with only an unknown key (not empty) becomes index 1.
    validateGroupRows(field(), [{ lot: '' }, { lot: 'A' }, { lot: '', extra: 1 }], 'w.rows', errors);
    expect(errors['w.rows[0].lot']).toBeUndefined();
    expect(errors['w.rows[1].lot']).toBe('Lot is required');
  });
});
