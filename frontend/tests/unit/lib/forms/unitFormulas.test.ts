import { describe, it, expect } from 'vitest';
import { calculateFieldValue } from '@/lib/forms/conditionalLogic';
import { computeCalculatedField } from '@/lib/forms/calculatedField';
import { evaluateOperator } from '@/lib/forms/operators';
import { evaluateGroupCondition } from '@/lib/forms/groupConditions';
import { validateGroupSum } from '@/lib/forms/groupRules';
import type { FormField } from '@/lib/forms/types';

const ctx = (dicing: Record<string, unknown>) => ({ formData: { dicing }, currentStep: 0 });
const deps = ['dicing.x_index', 'dicing.street'];

describe('calculateFieldValue with unit fields (NaN regression)', () => {
  it('converts unit fields to a common base before computing', () => {
    const context = ctx({ x_index: { value: 5, unit: 'mm' }, street: { value: 2, unit: 'mil' } });

    // 5 mm = 5000 um, 2 mil = 50.8 um
    expect(calculateFieldValue('dicing.x_index - dicing.street', deps, context)).toBeCloseTo(4949.2);
  });

  it('never returns NaN for a unit object', () => {
    const context = ctx({ x_index: { value: 5, unit: 'um' }, street: { value: 1, unit: 'um' } });

    expect(calculateFieldValue('dicing.x_index - dicing.street', deps, context)).toBe(4);
  });

  it('is null while a unit field has no number or no unit yet', () => {
    const noUnit = ctx({ x_index: { value: 5, unit: '' }, street: { value: 1, unit: 'um' } });
    const noNumber = ctx({ x_index: { value: '', unit: 'um' }, street: { value: 1, unit: 'um' } });

    expect(calculateFieldValue('dicing.x_index - dicing.street', deps, noUnit)).toBeNull();
    expect(calculateFieldValue('dicing.x_index - dicing.street', deps, noNumber)).toBeNull();
  });

  it('is null for a plain dependency that is not a number', () => {
    const context = ctx({ x_index: 'abc', street: 1 });

    expect(calculateFieldValue('dicing.x_index - dicing.street', deps, context)).toBeNull();
  });
});

describe('computeCalculatedField', () => {
  const finalDie: FormField = {
    id: 'final_die',
    type: 'unit',
    label: 'Final die',
    units: [
      { label: 'Microns', value: 'um', conversionFactor: 1 },
      { label: 'Millimeters', value: 'mm', conversionFactor: 1000 },
    ],
    calculate: { formula: 'dicing.x_index - dicing.street', dependencies: deps, unit: 'mm' },
  };
  const context = ctx({ x_index: { value: 5, unit: 'mm' }, street: { value: 50, unit: 'um' } });

  it('shows a unit result in the chosen unit', () => {
    expect(computeCalculatedField(finalDie, context)).toEqual({ value: 4.95, unit: 'mm' });
  });

  it('defaults to the first listed unit', () => {
    const field = { ...finalDie, calculate: { formula: finalDie.calculate!.formula, dependencies: deps } };

    expect(computeCalculatedField(field, context)).toEqual({ value: 4950, unit: 'um' });
  });

  it('is null when the result unit is not a known unit', () => {
    const field = { ...finalDie, units: [], calculate: { formula: finalDie.calculate!.formula, dependencies: deps } };

    expect(computeCalculatedField(field, context)).toBeNull();
  });

  it('converts a number field result when a unit is chosen, and keeps it as is otherwise', () => {
    const asNumber: FormField = { ...finalDie, type: 'number', units: undefined };
    const plain: FormField = { ...asNumber, calculate: { formula: 'dicing.x_index * 2', dependencies: ['dicing.x_index'] } };

    expect(computeCalculatedField(asNumber, context)).toBe(4.95);
    expect(computeCalculatedField(plain, ctx({ x_index: 3 }))).toBe(6);
  });

  it('is null while a dependency is missing, or for a field without a formula', () => {
    expect(computeCalculatedField(finalDie, ctx({}))).toBeNull();
    expect(computeCalculatedField({ id: 'a', type: 'number', label: 'A' }, context)).toBeNull();
  });
});

describe('cross-field rules on unit fields', () => {
  it('compares unit values after converting them to a common base', () => {
    expect(evaluateOperator({ value: 1, unit: 'mm' }, 'gt', { value: 30, unit: 'mil' })).toBe(true);
    expect(evaluateOperator({ value: 1, unit: 'mm' }, 'lt', 999)).toBe(false);
    expect(evaluateOperator({ value: 1, unit: 'mm' }, 'gte', 1000)).toBe(true);
    expect(evaluateOperator({ value: 1, unit: 'mm' }, 'lte', 1000)).toBe(true);
  });

  it('treats equal amounts in different units as equal', () => {
    expect(evaluateOperator({ value: 1, unit: 'mm' }, 'eq', { value: 1000, unit: 'um' })).toBe(true);
    expect(evaluateOperator({ value: 1, unit: 'mm' }, 'neq', { value: 1000, unit: 'um' })).toBe(false);
  });

  it('keeps plain equality for values that are not unit values', () => {
    expect(evaluateOperator('a', 'eq', 'a')).toBe(true);
    expect(evaluateOperator({ value: 1, unit: '' }, 'eq', { value: 1, unit: '' })).toBe(false);
  });

  it('sums unit children over group rows in a common base', () => {
    const context = {
      formData: { s: { rows: [{ w: { value: 1, unit: 'mm' } }, { w: { value: 500, unit: 'um' } }, { w: '' }] } },
      currentStep: 0,
    };

    expect(
      evaluateGroupCondition({ field: 's.rows', aggregate: { kind: 'sumOf', child: 'w' }, operator: 'eq', value: 1500 }, context)
    ).toBe(true);
  });

  it('checks a group total of unit values against a unit field', () => {
    const field: FormField = {
      id: 'lots',
      type: 'group',
      label: 'Lots',
      children: [{ id: 'w', type: 'unit', label: 'W' }],
      validation: { sumOf: { child: 'w', equalsField: 'total' } },
    };
    const rows = [{ w: { value: 1, unit: 'mm' } }, { w: { value: 500, unit: 'um' } }, { w: { value: 2, unit: '' } }];
    const errors: Record<string, string> = {};

    validateGroupSum(field, rows, 'lots', errors, { total: { value: 1.5, unit: 'mm' } });

    expect(errors).toEqual({});
  });
});
