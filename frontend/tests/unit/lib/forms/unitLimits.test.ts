import { describe, it, expect } from 'vitest';
import { checkUnitField, SELECT_UNIT_MESSAGE } from '@/lib/forms/unitLimits';
import type { FormField } from '@/lib/forms/types';

const street = (validation: FormField['validation']): FormField => ({
  id: 'street',
  type: 'unit',
  label: 'Street width',
  units: [
    { label: 'Microns', value: 'um', conversionFactor: 1 },
    { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
    { label: 'Millimeters', value: 'mm', conversionFactor: 1000 },
  ],
  validation,
});

describe('checkUnitField', () => {
  it('compares against a limit stored with its own unit, whatever unit the user picked', () => {
    const field = street({ min: 45, minUnit: 'um' });

    expect(checkUnitField(field, { value: 2, unit: 'mil' })).toBeUndefined();
    expect(checkUnitField(field, { value: 0.05, unit: 'mm' })).toBeUndefined();
    expect(checkUnitField(field, { value: 40, unit: 'um' })).toBe('Street width must be at least 45 um');
  });

  it('shows the limit in the unit the user picked', () => {
    const field = street({ min: 45, minUnit: 'um' });

    expect(checkUnitField(field, { value: 1, unit: 'mil' })).toBe('Street width must be at least 45 um (1.77 mil)');
  });

  it('checks max with its own unit', () => {
    const field = street({ max: 0.1, maxUnit: 'mm' });

    expect(checkUnitField(field, { value: 100, unit: 'um' })).toBeUndefined();
    expect(checkUnitField(field, { value: 5, unit: 'mil' })).toBe(
      'Street width must be at most 0.1 mm (3.94 mil)'
    );
  });

  it('reads a limit without a unit in the first listed unit', () => {
    const field = street({ max: 100 });

    expect(checkUnitField(field, { value: 5, unit: 'mil' })).toBe('Street width must be at most 100 um (3.94 mil)');
  });

  it('falls back to the first listed unit when the limit unit is no longer listed', () => {
    const field = street({ min: 10, minUnit: 'in' });

    expect(checkUnitField(field, { value: 5, unit: 'um' })).toBe('Street width must be at least 10 um');
  });

  it('uses the custom messages when set', () => {
    const field = street({ min: 45, minUnit: 'um', minMessage: 'Too narrow', max: 50, maxMessage: 'Too wide' });

    expect(checkUnitField(field, { value: 1, unit: 'um' })).toBe('Too narrow');
    expect(checkUnitField(field, { value: 99, unit: 'um' })).toBe('Too wide');
  });

  it('asks for a unit when a number is entered without one', () => {
    expect(checkUnitField(street({}), { value: 5, unit: '' })).toBe(SELECT_UNIT_MESSAGE);
    expect(checkUnitField(street({}), { value: 5 })).toBe('Select a unit of measurement');
    expect(checkUnitField(street({}), { value: 5, unit: 'inch' })).toBe(SELECT_UNIT_MESSAGE);
    expect(checkUnitField({ id: 'x', type: 'unit', label: 'X' }, { value: 5, unit: 'um' })).toBe(SELECT_UNIT_MESSAGE);
  });

  it('asks for a unit when a plain number is stored for a unit field', () => {
    expect(checkUnitField(street({}), 5)).toBe(SELECT_UNIT_MESSAGE);
  });

  it('accepts any amount with a listed unit when the field has no limits', () => {
    const { validation: _none, ...noLimits } = street({});

    expect(checkUnitField(noLimits, { value: 5, unit: 'mm' })).toBeUndefined();
  });

  it('has nothing to check without a number', () => {
    expect(checkUnitField(street({ min: 1 }), undefined)).toBeUndefined();
    expect(checkUnitField(street({ min: 1 }), { value: '', unit: '' })).toBeUndefined();
    expect(checkUnitField(street({ min: 1 }), { value: null, unit: 'um' })).toBeUndefined();
  });

  it('treats a unit without a conversion factor as factor 1', () => {
    const field: FormField = {
      id: 't',
      type: 'unit',
      label: 'T',
      units: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }],
      validation: { min: 10, minUnit: 'a' },
    };

    expect(checkUnitField(field, { value: 5, unit: 'b' })).toBe('T must be at least 10 a (10 b)');
  });
});
