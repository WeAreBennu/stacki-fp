import { describe, it, expect } from 'vitest';
import { createFormSchemaInput, updateFormSchemaInput } from '@/lib/forms/validation';

const validStep = {
  id: 'step_1',
  title: 'Step 1',
  fields: [
    {
      id: 'field_1',
      type: 'text' as const,
      label: 'Name',
    },
  ],
};

describe('createFormSchemaInput document number and revision', () => {
  it('accepts documentNumber and revision when present', () => {
    const result = createFormSchemaInput.parse({
      name: 'Test form',
      documentNumber: 'FM-1234',
      revision: 'A',
      steps: [validStep],
    });

    expect(result.documentNumber).toBe('FM-1234');
    expect(result.revision).toBe('A');
  });

  it('accepts a form that omits documentNumber and revision', () => {
    const result = createFormSchemaInput.parse({
      name: 'Test form',
      steps: [validStep],
    });

    expect(result.documentNumber).toBeUndefined();
    expect(result.revision).toBeUndefined();
  });

  it('rejects an empty string documentNumber', () => {
    expect(() =>
      createFormSchemaInput.parse({ name: 'Test form', documentNumber: '', steps: [validStep] })
    ).toThrow();
  });

  it('rejects an empty string revision', () => {
    expect(() =>
      createFormSchemaInput.parse({ name: 'Test form', revision: '', steps: [validStep] })
    ).toThrow();
  });
});

describe('updateFormSchemaInput document number and revision', () => {
  it('accepts documentNumber and revision when present', () => {
    const result = updateFormSchemaInput.parse({
      name: 'Test form',
      documentNumber: 'FM-1234',
      revision: 'A',
      steps: [validStep],
    });

    expect(result.documentNumber).toBe('FM-1234');
    expect(result.revision).toBe('A');
  });

  it('rejects an empty string documentNumber', () => {
    expect(() =>
      updateFormSchemaInput.parse({ name: 'Test form', documentNumber: '', steps: [validStep] })
    ).toThrow();
  });

  it('rejects an empty string revision', () => {
    expect(() =>
      updateFormSchemaInput.parse({ name: 'Test form', revision: '', steps: [validStep] })
    ).toThrow();
  });
});

describe('createFormSchemaInput', () => {
  it('accepts a valid minimal form', () => {
    const result = createFormSchemaInput.parse({
      name: 'Test form',
      steps: [validStep],
    });

    expect(result.name).toBe('Test form');
    expect(result.steps).toHaveLength(1);
  });

  it('rejects a missing name', () => {
    expect(() =>
      createFormSchemaInput.parse({ steps: [validStep] })
    ).toThrow();
  });

  it('rejects an empty steps array', () => {
    expect(() =>
      createFormSchemaInput.parse({ name: 'Test form', steps: [] })
    ).toThrow();
  });

  it('rejects an unknown field type', () => {
    expect(() =>
      createFormSchemaInput.parse({
        name: 'Test form',
        steps: [
          {
            id: 'step_1',
            title: 'Step 1',
            fields: [{ id: 'f1', type: 'not-a-real-type', label: 'X' }],
          },
        ],
      })
    ).toThrow();
  });

  it('accepts a ConditionGroup with AND/OR logic on a field', () => {
    const result = createFormSchemaInput.parse({
      name: 'Test form',
      steps: [
        {
          id: 'step_1',
          title: 'Step 1',
          fields: [
            {
              id: 'field_1',
              type: 'text',
              label: 'X',
              showIf: {
                logic: 'OR',
                rules: [
                  { field: 'step_0.a', operator: 'eq', value: true },
                  { field: 'step_0.b', operator: 'eq', value: true },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(result.steps[0].fields[0].showIf).toEqual({
      logic: 'OR',
      rules: [
        { field: 'step_0.a', operator: 'eq', value: true },
        { field: 'step_0.b', operator: 'eq', value: true },
      ],
    });
  });

  it('accepts a nested ConditionGroup', () => {
    const result = createFormSchemaInput.parse({
      name: 'Test form',
      steps: [
        {
          id: 'step_1',
          title: 'Step 1',
          fields: [
            {
              id: 'field_1',
              type: 'text',
              label: 'X',
              showIf: {
                logic: 'AND',
                rules: [
                  { field: 'step_0.a', operator: 'eq', value: true },
                  {
                    logic: 'OR',
                    rules: [{ field: 'step_0.b', operator: 'regex', value: '^x' }],
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(result.steps[0].fields[0].showIf).toBeDefined();
  });

  it('accepts conditional logic and validation config on a field', () => {
    const result = createFormSchemaInput.parse({
      name: 'Test form',
      steps: [
        {
          id: 'step_1',
          title: 'Step 1',
          fields: [
            {
              id: 'field_1',
              type: 'number',
              label: 'Age',
              validation: { required: true, min: 18, minMessage: 'Must be 18+' },
              showIf: [{ field: 'step_0.has_age', operator: 'eq', value: true }],
            },
          ],
        },
      ],
    });

    expect(result.steps[0].fields[0].validation?.min).toBe(18);
  });
});

describe('updateFormSchemaInput', () => {
  it('accepts a valid update payload', () => {
    const result = updateFormSchemaInput.parse({
      name: 'Renamed form',
      steps: [validStep],
    });

    expect(result.name).toBe('Renamed form');
  });

  it('rejects an empty steps array', () => {
    expect(() =>
      updateFormSchemaInput.parse({ name: 'Renamed form', steps: [] })
    ).toThrow();
  });
});

describe('field ids are unique within a form', () => {
  const field = (id: string) => ({ id, type: 'text' as const, label: id });
  const twoSteps = (a: string, b: string) => [
    { id: 'step_1', title: 'Step 1', fields: [field(a)] },
    { id: 'step_2', title: 'Step 2', fields: [field(b)] },
  ];

  it.each([
    ['createFormSchemaInput', createFormSchemaInput],
    ['updateFormSchemaInput', updateFormSchemaInput],
  ])('%s rejects the same field id twice in one form, even across steps', (_name, schema) => {
    const result = schema.safeParse({ name: 'Form', steps: twoSteps('first_name', 'first_name') });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('Field ID "first_name" is used more than once in this form');
  });

  it('accepts distinct ids (the same id in a different form is never a conflict)', () => {
    expect(createFormSchemaInput.safeParse({ name: 'Form', steps: twoSteps('first_name', 'last_name') }).success).toBe(true);
  });
});
