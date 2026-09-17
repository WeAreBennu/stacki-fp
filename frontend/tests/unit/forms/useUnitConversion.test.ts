import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useUnitConversion } from '@/components/forms/useUnitConversion';
import type { UnitOption } from '@/lib/forms/types';

const units: UnitOption[] = [
  { label: 'Microns', value: 'um', conversionFactor: 1 },
  { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
  { label: 'Millimeters', value: 'mm', conversionFactor: 1000 },
];

describe('useUnitConversion', () => {
  it('converts the value into every configured unit, including the current one', () => {
    const { result } = renderHook(() => useUnitConversion(100, 'um', units));

    expect(result.current).toEqual([
      { unit: 'um', label: 'Microns', formatted: '100' },
      { unit: 'mil', label: 'Mils', formatted: '3.937' },
      { unit: 'mm', label: 'Millimeters', formatted: '0.1' },
    ]);
  });

  it('returns an empty list when the value is null', () => {
    const { result } = renderHook(() => useUnitConversion(null, 'um', units));

    expect(result.current).toEqual([]);
  });

  it('returns an empty list when the current unit is not one of the configured units', () => {
    const { result } = renderHook(() => useUnitConversion(100, 'inch', units));

    expect(result.current).toEqual([]);
  });

  it('treats a unit missing conversionFactor as factor 1', () => {
    const unitsWithGap: UnitOption[] = [
      { label: 'Microns', value: 'um', conversionFactor: 1 },
      { label: 'Unknown', value: 'unknown' },
    ];

    const { result } = renderHook(() => useUnitConversion(5, 'um', unitsWithGap));

    expect(result.current).toEqual([
      { unit: 'um', label: 'Microns', formatted: '5' },
      { unit: 'unknown', label: 'Unknown', formatted: '5' },
    ]);
  });
});
