import { describe, it, expect } from 'vitest';
import { validateSubmission, validateDraftData } from '@/lib/forms/submissionValidation';
import type { FormSchema } from '@/lib/forms/types';

const schema: FormSchema = {
  id: 'schema-1',
  slug: 'test-schema',
  name: 'Test Schema',
  version: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'system',
  steps: [
    {
      id: 'step_1',
      title: 'Basics',
      fields: [
        { id: 'name', type: 'text', label: 'Name', validation: { required: true } },
        {
          id: 'service_type',
          type: 'select',
          label: 'Service Type',
          options: [
            { label: 'Back Grinding', value: 'back_grinding' },
            { label: 'Dicing', value: 'dicing' },
          ],
          validation: { required: true },
        },
      ],
    },
    {
      id: 'step_2',
      title: 'Back Grinding Details',
      showIf: [{ field: 'step_1.service_type', operator: 'eq', value: 'back_grinding' }],
      fields: [
        {
          id: 'die_width',
          type: 'number',
          label: 'Die Width',
          validation: { required: true, min: 1, max: 100 },
        },
        {
          id: 'street_width',
          type: 'number',
          label: 'Street Width',
          validation: { required: true, min: 1, max: 100 },
        },
        {
          id: 'total_width',
          type: 'number',
          label: 'Total Width',
          calculate: {
            formula: 'step_2.die_width + step_2.street_width',
            dependencies: ['step_2.die_width', 'step_2.street_width'],
          },
        },
        {
          id: 'notes',
          type: 'text',
          label: 'Notes',
          showIf: [{ field: 'step_2.die_width', operator: 'gt', value: 50 }],
          validation: { required: true },
        },
      ],
    },
  ],
};

describe('validateSubmission', () => {
  it('is valid for a complete, correct submission', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'back_grinding' },
      step_2: { die_width: 10, street_width: 5, total_width: 15 },
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('reports a required field missing on an active step', () => {
    const result = validateSubmission(schema, {
      step_1: { service_type: 'back_grinding' },
      step_2: { die_width: 10, street_width: 5 },
    });

    expect(result.valid).toBe(false);
    expect(result.errors['step_1.name']).toBeDefined();
  });

  it('does not require fields on a step hidden by showIf', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'dicing' },
    });

    expect(result.valid).toBe(true);
    expect(result.errors['step_2.die_width']).toBeUndefined();
  });

  it('requires a field once its own showIf condition becomes true', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'back_grinding' },
      step_2: { die_width: 60, street_width: 5, total_width: 65 },
    });

    expect(result.valid).toBe(false);
    expect(result.errors['step_2.notes']).toBeDefined();
  });

  it('does not require a field-level conditional field when its condition is false', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'back_grinding' },
      step_2: { die_width: 10, street_width: 5, total_width: 15 },
    });

    expect(result.valid).toBe(true);
  });

  it('rejects a select value that is not one of the declared options', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'not_a_real_service' },
    });

    expect(result.valid).toBe(false);
    expect(result.errors['step_1.service_type']).toBeDefined();
  });

  it('recomputes a calculated field server-side instead of trusting the client value', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'back_grinding' },
      step_2: { die_width: 10, street_width: 5, total_width: 999 }, // tampered
    });

    expect(result.valid).toBe(true);
    expect(result.data.step_2.total_width).toBe(15);
  });

  it('drops a submitted calculated value the server cannot compute', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'back_grinding' },
      step_2: { die_width: 10, total_width: 999 }, // street_width cleared, stale total posted
    });

    expect(result.data.step_2).not.toHaveProperty('total_width');
  });

  it('applies unit conversion to min/max on unit-typed fields', () => {
    const unitSchema: FormSchema = {
      ...schema,
      steps: [
        {
          id: 'step_1',
          title: 'Unit step',
          fields: [
            {
              id: 'thickness',
              type: 'unit',
              label: 'Thickness',
              units: [
                { label: 'Microns', value: 'um', conversionFactor: 1 },
                { label: 'Millimeters', value: 'mm', conversionFactor: 1000 },
              ],
              validation: { max: 500 },
            },
          ],
        },
      ],
    };

    const result = validateSubmission(unitSchema, {
      step_1: { thickness: { value: 1, unit: 'mm' } }, // 1mm = 1000um, over max
    });

    expect(result.valid).toBe(false);
    expect(result.errors['step_1.thickness']).toBeDefined();
  });

  it('rejects a submission containing a field id that does not exist in the schema', () => {
    const result = validateSubmission(schema, {
      step_1: { name: 'Ada', service_type: 'dicing', not_a_real_field: 'x' },
    });

    expect(result.valid).toBe(false);
    expect(result.errors['step_1.not_a_real_field']).toBeDefined();
  });
});

describe('validateDraftData', () => {
  it('allows a partial draft missing required fields', () => {
    const result = validateDraftData(schema, {
      step_1: { name: 'Ada' },
    });

    expect(result.valid).toBe(true);
  });

  it('still rejects an unknown field id in a draft', () => {
    const result = validateDraftData(schema, {
      step_1: { made_up_field: 'x' },
    });

    expect(result.valid).toBe(false);
    expect(result.errors['step_1.made_up_field']).toBeDefined();
  });

  it('still rejects a value outside a select field declared options', () => {
    const result = validateDraftData(schema, {
      step_1: { service_type: 'not_a_real_service' },
    });

    expect(result.valid).toBe(false);
    expect(result.errors['step_1.service_type']).toBeDefined();
  });

  it('allows an empty draft', () => {
    const result = validateDraftData(schema, {});

    expect(result.valid).toBe(true);
  });
});
