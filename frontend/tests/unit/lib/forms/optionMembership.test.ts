import { describe, it, expect } from 'vitest';
import { checkOptionMembership } from '@/lib/forms/optionMembership';
import type { FormField } from '@/lib/forms/types';

const select = {
  id: 'size',
  type: 'select',
  label: 'Size',
  options: [{ label: '4 in', value: '4' }],
} as unknown as FormField;

const unit = {
  id: 'thickness',
  type: 'unit',
  label: 'Thickness',
  units: [{ label: 'mm', value: 'mm' }],
} as unknown as FormField;

describe('checkOptionMembership', () => {
  it('accepts allowed select values, including each value of a list', () => {
    const errors: Record<string, string> = {};
    checkOptionMembership(select, '4', errors, 'k');
    checkOptionMembership(select, ['4'], errors, 'k2');
    expect(errors).toEqual({});
  });

  it('flags a select value that is not an option', () => {
    const errors: Record<string, string> = {};
    checkOptionMembership(select, '9', errors, 'k');
    expect(errors.k).toBe('Size has an invalid value');
  });

  it('ignores empty values and fields without options', () => {
    const errors: Record<string, string> = {};
    checkOptionMembership(select, '', errors, 'k');
    checkOptionMembership(select, null, errors, 'k');
    checkOptionMembership({ id: 'x', type: 'text', label: 'X' } as unknown as FormField, 'anything', errors, 'k');
    expect(errors).toEqual({});
  });

  it('flags a unit that is not one of the field units', () => {
    const errors: Record<string, string> = {};
    checkOptionMembership(unit, { value: 1, unit: 'cm' }, errors, 'k');
    expect(errors.k).toBe('Thickness has an invalid value');
  });

  it('accepts an allowed unit and ignores a unit value without a unit', () => {
    const errors: Record<string, string> = {};
    checkOptionMembership(unit, { value: 1, unit: 'mm' }, errors, 'k');
    checkOptionMembership(unit, { value: 1 }, errors, 'k2');
    checkOptionMembership(unit, 5, errors, 'k3');
    expect(errors).toEqual({});
  });
});
