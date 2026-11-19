import { describe, it, expect } from 'vitest';
import {
  clientSteps,
  hasInternal,
  setInternal,
  internalAnswersOf,
  withStoredInternal,
  withoutInternalAnswers,
} from '@/lib/forms/internalFields';
import type { FormField, FormStep } from '@/lib/forms/types';

// A sheet with the QP review block: an internal field and an internal step.
const steps: FormStep[] = [
  {
    id: 'die',
    title: 'Die',
    fields: [
      { id: 'pad', type: 'number', label: 'Pad opening' },
      { id: 'qp_note', type: 'text', label: 'QP note', internal: true, validation: { required: true } },
    ],
    rules: [
      { id: 'r1', field: 'pad', operator: 'gt', right: { value: 0 }, severity: 'error', message: 'Pad' },
      { id: 'r2', field: 'qp_note', operator: 'neq', right: { value: 'x' }, severity: 'warning', message: 'Note' },
    ],
  },
  { id: 'review', title: 'QP review', internal: true, fields: [{ id: 'signed_by', type: 'text', label: 'Signed by' }] },
  { id: 'plain', title: 'Plain', fields: [{ id: 'a', type: 'text', label: 'A' }] },
];

describe('clientSteps', () => {
  it('leaves out internal steps, internal fields and rules on them', () => {
    const out = clientSteps(steps);
    expect(out.map((s) => s.id)).toEqual(['die', 'plain']);
    expect(out[0].fields.map((f) => f.id)).toEqual(['pad']);
    expect(out[0].rules?.map((r) => r.id)).toEqual(['r1']);
    expect(out[1]).toBe(steps[2]);
  });

  it('adds no rules list to a step that had none', () => {
    const [step] = clientSteps([{ id: 's', title: 'S', fields: [{ id: 'x', type: 'text', label: 'X', internal: true }] }]);
    expect(step).toEqual({ id: 's', title: 'S', fields: [] });
  });
});

describe('hasInternal', () => {
  it('is true for an internal step or field only', () => {
    expect(hasInternal(steps)).toBe(true);
    expect(hasInternal([steps[1]])).toBe(true);
    expect(hasInternal([steps[2]])).toBe(false);
  });
});

describe('answers', () => {
  const stored = {
    die: { pad: 50, qp_note: 'checked' },
    review: { signed_by: 'QP' },
    plain: { a: 'x' },
    unknown: { z: 1 },
  };

  it('splits stored answers into the client part and the internal part', () => {
    expect(withoutInternalAnswers(steps, stored)).toEqual({ die: { pad: 50 }, plain: { a: 'x' }, unknown: { z: 1 } });
    expect(internalAnswersOf(steps, stored)).toEqual({ die: { qp_note: 'checked' }, review: { signed_by: 'QP' } });
  });

  it('keeps a step whose only answer is internal as an empty client step', () => {
    expect(withoutInternalAnswers(steps, { die: { qp_note: 'n' } })).toEqual({ die: {} });
  });

  it('keeps stored internal values when a client posts its answers', () => {
    const posted = { die: { pad: 60 }, plain: { a: 'y' } };
    expect(withStoredInternal(steps, posted, stored)).toEqual({
      die: { pad: 60, qp_note: 'checked' },
      plain: { a: 'y' },
      review: { signed_by: 'QP' },
    });
  });
});

describe('setInternal', () => {
  it('sets the flag and removes it instead of storing false', () => {
    const field: FormField = { id: 'a', type: 'text', label: 'A' };
    expect(setInternal(field, true)).toEqual({ ...field, internal: true });
    expect(setInternal({ ...field, internal: true }, false)).toEqual(field);
  });
});
