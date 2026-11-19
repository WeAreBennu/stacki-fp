import { describe, it, expect } from 'vitest';
import { createFormSchemaInput } from '@/lib/forms/validation';

const formWith = (field: Record<string, unknown>) => ({
  name: 'Dicing',
  steps: [{ id: 's', title: 'S', fields: [{ id: 'street', type: 'unit', label: 'Street width', ...field }] }],
});

const units = [
  { label: 'Microns', value: 'um', conversionFactor: 1 },
  { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
];

const messages = (field: Record<string, unknown>) => {
  const result = createFormSchemaInput.safeParse(formWith(field));
  return result.success ? [] : result.error.issues.map(issue => issue.message);
};

describe('unit field schema checks', () => {
  it('accepts limits stored with a unit of the field and a result unit', () => {
    const field = {
      units,
      validation: { min: 45, minUnit: 'um', max: 2, maxUnit: 'mil' },
      calculate: { formula: 'waferPrep.dicing.a', dependencies: ['waferPrep.dicing.a'], unit: 'mil' },
    };

    expect(messages(field)).toEqual([]);
  });

  it('rejects units that measure different things', () => {
    const field = { units: [...units, { label: 'Grams', value: 'g', conversionFactor: 1 }] };

    expect(messages(field)).toEqual([
      'Street width mixes unit families (length, mass). All units of a field must measure the same thing.',
    ]);
  });

  it('rejects a limit or result unit that is not one of the field units', () => {
    const field = {
      units,
      validation: { min: 1, minUnit: 'mm', max: 2, maxUnit: 'in' },
      calculate: { formula: 'waferPrep.dicing.a', dependencies: ['waferPrep.dicing.a'], unit: 'nm' },
    };

    expect(messages(field)).toEqual([
      'Street width: the min unit "mm" is not one of its units',
      'Street width: the max unit "in" is not one of its units',
      'Street width: the result unit "nm" is not one of its units',
    ]);
  });

  it('rejects a limit unit on a unit field with no units yet', () => {
    expect(messages({ validation: { min: 1, minUnit: 'um' } })).toEqual([
      'Street width: the min unit "um" is not one of its units',
    ]);
  });

  it('does not apply the unit checks to other field types', () => {
    const result = createFormSchemaInput.safeParse({
      name: 'F',
      steps: [{ id: 's', title: 'S', fields: [{ id: 'n', type: 'number', label: 'N', validation: { min: 1 } }] }],
    });

    expect(result.success).toBe(true);
  });
});
