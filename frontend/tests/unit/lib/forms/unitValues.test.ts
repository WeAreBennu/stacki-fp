import { describe, it, expect } from 'vitest';
import { unitFamilyOf, mixedUnitFamilies } from '@/lib/forms/unitCatalog';
import { isUnitValue, toBase, fromBase, toComparable } from '@/lib/forms/unitValues';

describe('unitFamilyOf', () => {
  it('knows the length, mass and time units', () => {
    expect(unitFamilyOf('um')).toBe('length');
    expect(unitFamilyOf('mil')).toBe('length');
    expect(unitFamilyOf('g')).toBe('mass');
    expect(unitFamilyOf('s')).toBe('time');
  });

  it('returns undefined for a unit it does not know', () => {
    expect(unitFamilyOf('furlong')).toBeUndefined();
  });
});

describe('mixedUnitFamilies', () => {
  it('lists the families when units measure different things', () => {
    expect(mixedUnitFamilies([{ value: 'um' }, { value: 'g' }])).toEqual(['length', 'mass']);
  });

  it('is empty when every known unit is in one family, ignoring unknown units', () => {
    expect(mixedUnitFamilies([{ value: 'um' }, { value: 'mm' }, { value: 'custom' }])).toEqual([]);
  });
});

describe('isUnitValue', () => {
  it('is true only for a { value, unit } object', () => {
    expect(isUnitValue({ value: 5, unit: 'um' })).toBe(true);
    expect(isUnitValue(5)).toBe(false);
    expect(isUnitValue(null)).toBe(false);
    expect(isUnitValue({ value: 5 })).toBe(false);
  });
});

describe('toBase', () => {
  it('converts a unit value to its family base unit', () => {
    expect(toBase({ value: 2, unit: 'mm' })).toBe(2000);
    expect(toBase({ value: '1', unit: 'mil' })).toBeCloseTo(25.4);
  });

  it('is null without a number, without a unit, or for an unknown unit', () => {
    expect(toBase({ value: '', unit: 'um' })).toBeNull();
    expect(toBase({ value: null, unit: 'um' })).toBeNull();
    expect(toBase({ value: 'abc', unit: 'um' })).toBeNull();
    expect(toBase({ value: 5, unit: '' })).toBeNull();
    expect(toBase({ value: 5, unit: 'furlong' })).toBeNull();
  });
});

describe('fromBase', () => {
  it('converts a base amount into the given unit, without float noise', () => {
    expect(fromBase(2000, 'mm')).toBe(2);
    expect(fromBase(0.1 + 0.2, 'um')).toBe(0.3);
  });

  it('is null for an unknown unit', () => {
    expect(fromBase(1, 'furlong')).toBeNull();
    expect(fromBase(1, undefined)).toBeNull();
  });
});

describe('toComparable', () => {
  it('turns a unit value into its base amount and anything else into a number', () => {
    expect(toComparable({ value: 1, unit: 'mm' })).toBe(1000);
    expect(toComparable('12')).toBe(12);
  });

  it('is NaN for a unit value that cannot be converted', () => {
    expect(toComparable({ value: 1, unit: '' })).toBeNaN();
  });
});
