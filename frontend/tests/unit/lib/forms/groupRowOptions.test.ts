import { describe, it, expect } from 'vitest';
import { validateGroupRows } from '@/lib/forms/groupValidation';
import type { FormField } from '@/lib/forms/types';

const field = {
  id: 'rows',
  type: 'group',
  label: 'Rows',
  children: [{ id: 'size', type: 'select', label: 'Size', options: [{ label: '4', value: '4' }] }],
} as unknown as FormField;

describe('validateGroupRows option checks', () => {
  it('checks option values of child fields in each row, keyed by stripped row index', () => {
    const errors: Record<string, string> = {};
    validateGroupRows(field, [{ size: '4' }, { size: '9' }], 'w.rows', errors);
    expect(errors).toEqual({ 'w.rows[1].size': 'Size has an invalid value' });
  });
});
