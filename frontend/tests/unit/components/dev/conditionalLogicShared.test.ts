import { describe, it, expect } from 'vitest';
import {
  firstValidOperator,
  isOperatorValidForType,
  getAvailableFields,
  defaultValueForField,
  resolveConditionForFieldChange,
  type AvailableField,
} from '@/components/dev/conditionalLogicShared';
import type { FormStep, FieldCondition } from '@/lib/forms/types';

describe('firstValidOperator', () => {
  it('returns eq for a single (boolean) checkbox field with no options', () => {
    expect(firstValidOperator('checkbox')).toBe('eq');
  });

  it('returns in for a checkbox group field with options', () => {
    expect(firstValidOperator('checkbox', true)).toBe('in');
  });

  it('returns undefined when no operator supports the field type', () => {
    expect(firstValidOperator('file')).toBeUndefined();
  });
});

describe('isOperatorValidForType', () => {
  it('accepts eq for a single (boolean) checkbox field', () => {
    expect(isOperatorValidForType('checkbox', 'eq')).toBe(true);
  });

  it('rejects in for a single (boolean) checkbox field', () => {
    expect(isOperatorValidForType('checkbox', 'in')).toBe(false);
  });

  it('accepts in for a checkbox group field with options', () => {
    expect(isOperatorValidForType('checkbox', 'in', true)).toBe(true);
  });

  it('rejects eq for a checkbox group field with options', () => {
    expect(isOperatorValidForType('checkbox', 'eq', true)).toBe(false);
  });
});

describe('defaultValueForField', () => {
  it('defaults a single (boolean) checkbox field to false', () => {
    expect(defaultValueForField({ fieldType: 'checkbox' })).toBe(false);
  });

  it('defaults a checkbox group field (with options) to an empty string', () => {
    expect(defaultValueForField({ fieldType: 'checkbox', hasOptions: true })).toBe('');
  });

  it('defaults a text field to an empty string', () => {
    expect(defaultValueForField({ fieldType: 'text' })).toBe('');
  });
});

describe('resolveConditionForFieldChange', () => {
  const fields: AvailableField[] = [
    { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'age', fieldLabel: 'Age', fieldType: 'number' },
  ];

  it('returns the condition unchanged when the new field path matches nothing', () => {
    const condition: FieldCondition = { field: 'step_1.age', operator: 'gt', value: '18' };

    const result = resolveConditionForFieldChange(condition, 'step_9.missing', fields);

    expect(result).toBe(condition);
  });

  it('updates field, operator and value when the new field path matches an available field', () => {
    const condition: FieldCondition = { field: 'step_1.age', operator: 'gt', value: '18' };
    const fieldsWithName: AvailableField[] = [
      ...fields,
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'name', fieldLabel: 'Name', fieldType: 'text' },
    ];

    const result = resolveConditionForFieldChange(condition, 'step_1.name', fieldsWithName);

    expect(result).toEqual({ field: 'step_1.name', operator: 'eq', value: '' });
  });
});

describe('getAvailableFields', () => {
  it('excludes a field type with no valid comparison operator', () => {
    const steps: FormStep[] = [
      {
        id: 'step_1',
        title: 'Step 1',
        fields: [
          { id: 'name', type: 'text', label: 'Name' },
          { id: 'drawing', type: 'file', label: 'Drawing' },
        ],
      },
      { id: 'step_2', title: 'Step 2', fields: [] },
    ];

    const available = getAvailableFields(steps, 'step_2');

    expect(available.map(f => f.fieldId)).toEqual(['name']);
  });
});
