import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { validateGroupFields } from '@/lib/forms/groupRules';
import { validateGroupRows } from '@/lib/forms/groupValidation';
import type { FormField, FormSchema } from '@/lib/forms/types';

// A child that only shows for some rows must only be validated for them.
const group = {
  id: 'rows',
  type: 'group',
  label: 'Seals',
  children: [
    { id: 'kind', type: 'text', label: 'Kind' },
    {
      id: 'detail',
      type: 'text',
      label: 'Detail',
      validation: { required: true },
      showIf: [{ field: 'row.kind', operator: 'eq', value: 'other' }],
    },
    {
      id: 'note',
      type: 'text',
      label: 'Note',
      validation: { required: true },
      showIf: [{ field: 'spec.mode', operator: 'eq', value: 'strict' }],
    },
  ],
} as unknown as FormField;

const schema = {
  id: 'f',
  steps: [
    { id: 'spec', title: 'Spec', fields: [{ id: 'mode', type: 'text', label: 'Mode' }] },
    { id: 's', title: 'S', fields: [group] },
  ],
} as unknown as FormSchema;

describe('row child showIf in validation', () => {
  it('skips a required child hidden in that row and checks it where shown', () => {
    const errors: Record<string, string> = {};
    validateGroupRows(group, [{ kind: 'std' }, { kind: 'other' }], 'rows', errors);
    expect(errors).toEqual({ 'rows[1].detail': 'Detail is required' });
  });

  it('applies the same rule on submit', () => {
    const r = validateSubmission(schema, { s: { rows: [{ kind: 'std' }, { kind: 'other' }] } });
    expect(r.errors).toEqual({ 's.rows[1].detail': 'Detail is required' });
  });

  it('reads other steps of the form for a child showIf', () => {
    const r = validateSubmission(schema, { spec: { mode: 'strict' }, s: { rows: [{ kind: 'std' }] } });
    expect(r.errors).toEqual({ 's.rows[0].note': 'Note is required' });
  });

  it('passes the form data through the client step check', () => {
    expect(validateGroupFields([group], { rows: [{ kind: 'std' }] }, { spec: { mode: 'strict' } })).toEqual({
      'rows[0].note': 'Note is required',
    });
    expect(validateGroupFields([group], { rows: [{ kind: 'std' }] })).toEqual({});
  });
});
