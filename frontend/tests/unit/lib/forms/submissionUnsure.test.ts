import { describe, it, expect } from 'vitest';
import { validateSubmission, validateDraftData } from '@/lib/forms/submissionValidation';
import { validateStepFields } from '@/lib/forms/stepValidation';
import { pruneHidden } from '@/lib/flows/pruneHidden';
import type { FormField, FormSchema } from '@/lib/forms/types';

const pad: FormField = { id: 'pad', type: 'number', label: 'Pad opening', allowUnsure: true, validation: { required: true, min: 10 } };
const note: FormField = { id: 'finish_note', type: 'info', label: 'Lead finish', help: { text: 'QP standard is matte tin.' } };
const name: FormField = { id: 'name', type: 'text', label: 'Name' };
const schema = { steps: [{ id: 'die', title: 'Die', fields: [note, pad, name] }] } as unknown as FormSchema;

describe('"I\'m not sure" answers (#122)', () => {
  it('lets an unsure required field through, drops its value and flags it for QP review', () => {
    const result = validateSubmission(schema, { die: { pad: 3, pad__unsure: true } });
    expect(result.valid).toBe(true);
    expect(result.data.die).toEqual({ pad__unsure: true });
    expect(result.warnings).toEqual([
      { ruleId: 'unsure', key: 'die.pad', severity: 'review', message: 'Pad opening: the client is not sure and asks QP for help.' },
    ]);
  });

  it('checks the field as usual when the choice is false or missing', () => {
    expect(validateSubmission(schema, { die: { pad__unsure: false } }).errors).toEqual({ 'die.pad': 'Pad opening is required' });
    expect(validateSubmission(schema, { die: { pad: 20 } }).valid).toBe(true);
  });

  it('refuses a choice that is not a boolean', () => {
    const result = validateSubmission(schema, { die: { pad: 20, pad__unsure: 'yes' } });
    expect(result.errors).toEqual({ 'die.pad__unsure': 'Pad opening has an invalid value' });
  });

  it('refuses a choice on a field that does not offer it', () => {
    expect(validateSubmission(schema, { die: { pad: 20, name__unsure: true } }).errors).toEqual({
      'die.name__unsure': 'Unknown field: die.name__unsure',
    });
    expect(validateDraftData(schema, { die: { pad__unsure: true } }).valid).toBe(true);
  });

  it('skips an unsure field in the runner check', () => {
    expect(validateStepFields([pad], { pad__unsure: true }).valid).toBe(true);
    expect(validateStepFields([pad], {}).errors).toEqual({ pad: 'Pad opening is required' });
  });

  it('drops the choice of a hidden field', () => {
    const steps = [{ id: 's', title: 'S', fields: [{ ...pad, showIf: [{ field: 's.name', operator: 'eq', value: 'x' }] }, name] }] as any;
    expect(pruneHidden(steps, { s: { name: 'y', pad: 1, pad__unsure: true } }, { formData: {}, currentStep: 0 })).toEqual({ s: { name: 'y' } });
  });
});

describe('info blocks (#122)', () => {
  it('hold no answer: never required, and a posted value is refused', () => {
    const required = { steps: [{ id: 'die', title: 'Die', fields: [{ ...note, validation: { required: true } }] }] } as unknown as FormSchema;
    expect(validateSubmission(required, { die: {} }).valid).toBe(true);
    expect(validateSubmission(schema, { die: { pad: 20, finish_note: 'x' } }).errors).toEqual({
      'die.finish_note': 'Unknown field: die.finish_note',
    });
    expect(validateStepFields([{ ...note, validation: { required: true } }], {}).valid).toBe(true);
  });
});
