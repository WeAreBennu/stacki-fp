import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import type { FormSchema } from '@/lib/forms/types';

const group = (showIf?: unknown) => ({
  id: 'rows',
  type: 'group',
  label: 'Wafers',
  minRows: 2,
  children: [{ id: 'lot', type: 'text', label: 'Lot' }],
  ...(showIf ? { showIf } : {}),
});

const hidden = [{ field: 'a.flag', operator: 'eq', value: 'yes' }];

describe('empty rows of a hidden group', () => {
  it('are not stored when the group is hidden by its showIf', () => {
    const schema = {
      id: 'f',
      steps: [{ id: 'a', title: 'A', fields: [{ id: 'flag', type: 'text', label: 'Flag' }, group(hidden)] }],
    } as unknown as FormSchema;
    const r = validateSubmission(schema, { a: { flag: 'no', rows: [{}, { lot: 'A' }, { lot: '' }] } });
    expect(r.valid).toBe(true);
    expect(r.data.a.rows).toEqual([{ lot: 'A' }]);
  });

  it('are not stored when the step is hidden, and a missing value stays missing', () => {
    const schema = {
      id: 'f',
      steps: [
        { id: 'a', title: 'A', fields: [{ id: 'flag', type: 'text', label: 'Flag' }] },
        { id: 'b', title: 'B', showIf: hidden, fields: [group(), { ...group(), id: 'other' }] },
      ],
    } as unknown as FormSchema;
    const r = validateSubmission(schema, { a: { flag: 'no' }, b: { rows: [{}, { lot: 'B' }] } });
    expect(r.data.b).toEqual({ rows: [{ lot: 'B' }] });
  });
});
