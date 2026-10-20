import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { sharedValue } from '@/lib/forms/groupRows';
import type { FormSchema } from '@/lib/forms/types';

// "Same for all" and "waive" toggles collapse a child out of the rows: a row
// that only holds a shared or waived value has nothing of its own, so it is
// empty, and every stored row carries the one shared value.
const schema = {
  id: 'f',
  steps: [
    {
      id: 's',
      title: 'S',
      fields: [
        {
          id: 'rows',
          type: 'group',
          label: 'Wafers',
          minRows: 2,
          rowToggles: [
            { id: 'same', label: 'Same lot for all', childId: 'lot', mode: 'shared' },
            { id: 'nowafer', label: 'Waive wafer ID', childId: 'wafer', mode: 'waive' },
          ],
          children: [
            { id: 'lot', type: 'text', label: 'Lot' },
            { id: 'wafer', type: 'text', label: 'Wafer ID' },
            { id: 'size', type: 'text', label: 'Size' },
          ],
        },
      ],
    },
  ],
} as unknown as FormSchema;

const submit = (rows: unknown[], toggles: Record<string, boolean>) =>
  validateSubmission(schema, { s: { rows, rows__toggles: toggles } });

describe('shared and waived children and empty rows', () => {
  it('does not store or count a row that only holds the shared value', () => {
    const r = submit([{ lot: 'A', size: '6' }, { lot: 'A' }], { same: true });
    expect(r.data.s.rows).toEqual([{ lot: 'A', size: '6' }]);
    expect(r.errors['s.rows']).toBe('Wafers needs at least 2 rows');
  });

  it('does not store or count a row that only holds a waived value', () => {
    const r = submit([{ size: '6' }, { wafer: 'W2' }], { nowafer: true });
    expect(r.data.s.rows).toEqual([{ size: '6' }]);
    expect(r.errors['s.rows']).toBe('Wafers needs at least 2 rows');
  });

  it('stores the one shared value on every row, replacing stale row values', () => {
    const r = submit([{ size: '6' }, { lot: 'B', size: '8' }, { lot: 'C', size: '4' }], { same: true });
    expect(r.data.s.rows).toEqual([
      { lot: 'B', size: '6' },
      { lot: 'B', size: '8' },
      { lot: 'B', size: '4' },
    ]);
  });

  it('keeps row values as they are when the shared toggle is off', () => {
    const r = submit([{ lot: 'A', size: '6' }, { lot: 'B' }], { same: false });
    expect(r.data.s.rows).toEqual([{ lot: 'A', size: '6' }, { lot: 'B' }]);
  });

  it('counts rows by all children when every child is shared', () => {
    const only = {
      ...schema,
      steps: [
        {
          ...schema.steps[0],
          fields: [{ ...schema.steps[0].fields[0], minRows: 0, children: [{ id: 'lot', type: 'text', label: 'Lot' }] }],
        },
      ],
    } as unknown as FormSchema;
    const r = validateSubmission(only, { s: { rows: [{ lot: 'A' }, {}], rows__toggles: { same: true } } });
    expect(r.data.s.rows).toEqual([{ lot: 'A' }]);
  });
});

describe('sharedValue on the client', () => {
  it('reads the first non-empty value, as the server does', () => {
    expect(sharedValue([{ lot: '' }, { lot: 'B' }], 'lot')).toBe('B');
    expect(sharedValue([{}, {}], 'lot')).toBeUndefined();
    expect(sharedValue([], 'lot')).toBeUndefined();
  });
});
