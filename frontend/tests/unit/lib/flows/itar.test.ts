import { describe, it, expect } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import { isItarOrder, ITAR_UPLOADS_DISABLED_MESSAGE, withItarAnswer } from '@/lib/flows/itar';
import { validateStepFields } from '@/lib/forms/stepValidation';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import type { FormField, FormSchema } from '@/lib/forms/types';

describe('itar helpers', () => {
  it('returns false when start or order or itar is missing or no', () => {
    expect(isItarOrder(undefined)).toBe(false);
    expect(isItarOrder(emptyAnswers())).toBe(false);
    expect(isItarOrder(withItarAnswer(emptyAnswers(), 'no'))).toBe(false);
  });

  it('returns true when start.order.itar is yes', () => {
    const yes = withItarAnswer(emptyAnswers(), 'yes');
    expect(isItarOrder(yes)).toBe(true);
  });

  it('clears start.order.itar without mutating other order fields when set to undefined', () => {
    const base = {
      ...emptyAnswers(),
      start: { order: { itar: 'yes', medical: 'no' } },
    };
    const cleared = withItarAnswer(base, undefined);
    expect(cleared.start.order).toEqual({ medical: 'no' });
    expect('itar' in (cleared.start.order ?? {})).toBe(false);
    expect(base.start.order.itar).toBe('yes');
  });

  it('exposes a clear disabled-upload explanation message', () => {
    expect(ITAR_UPLOADS_DISABLED_MESSAGE).toMatch(/disabled/i);
    expect(ITAR_UPLOADS_DISABLED_MESSAGE).toMatch(/ITAR/i);
    expect(ITAR_UPLOADS_DISABLED_MESSAGE).toMatch(/QP/i);
  });
});

describe('ITAR file upload validation', () => {
  const fileField: FormField = {
    id: 'drawing',
    type: 'file',
    label: 'Drawing',
    validation: { required: true },
  };
  const textField: FormField = {
    id: 'note',
    type: 'text',
    label: 'Note',
    validation: { required: true },
  };

  it('skips required check for file fields when skipFileRequired is true', () => {
    const result = validateStepFields([fileField, textField], { note: 'ok' }, { skipFileRequired: true });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('still requires file fields when skipFileRequired is false or omitted', () => {
    const result = validateStepFields([fileField], {});
    expect(result.valid).toBe(false);
    expect(result.errors.drawing).toBe('Drawing is required');
  });

  it('allows submitting a schema with a required file field when scope is ITAR', () => {
    const schema = {
      steps: [{ id: 's1', title: 'Step 1', fields: [fileField, textField] }],
    } as FormSchema;
    const itarScope = {
      start: { order: { itar: 'yes' } },
      furnished: {},
      waferPrep: null,
    };
    const result = validateSubmission(schema, { s1: { note: 'ok' } }, itarScope);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });
});
