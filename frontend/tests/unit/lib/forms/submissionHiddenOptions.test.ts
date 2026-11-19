import { describe, it, expect } from 'vitest';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import type { FormSchema } from '@/lib/forms/types';

const schema = {
  steps: [
    {
      id: 'die',
      title: 'Die',
      fields: [
        { id: 'pad', type: 'number', label: 'Pad opening' },
        {
          id: 'wire',
          type: 'radio',
          label: 'Wire size',
          options: [
            { label: '0.7 mil', value: '0_7' },
            { label: '1.0 mil', value: '1_0', showIf: [{ field: 'die.pad', operator: 'gt', value: 50 }] },
          ],
        },
      ],
    },
  ],
} as unknown as FormSchema;

describe('validateSubmission with conditional options', () => {
  it('refuses an option that is hidden by the other answers', () => {
    const result = validateSubmission(schema, { die: { pad: 40, wire: '1_0' } });
    expect(result.errors).toEqual({ 'die.wire': 'Wire size: "1.0 mil" is not available with your other answers.' });
  });

  it('accepts the option once its condition holds', () => {
    expect(validateSubmission(schema, { die: { pad: 60, wire: '1_0' } }).valid).toBe(true);
  });

  it('reports a value that is not an option at all as invalid, not as hidden', () => {
    const result = validateSubmission(schema, { die: { pad: 40, wire: 'nope' } });
    expect(result.errors['die.wire']).toBe('Wire size has an invalid value');
  });
});
