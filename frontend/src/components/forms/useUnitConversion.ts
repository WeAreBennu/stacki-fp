// Live conversions of a value into every unit configured on a field

import { useMemo } from 'react';
import type { UnitOption } from '@/lib/forms/types';
import { convertBetweenUnits, formatWithSignificantFigures } from '@/lib/forms/unitConversions';

export interface UnitConversion {
  unit: string;
  label: string;
  formatted: string;
}

export function useUnitConversion(
  value: number | null,
  currentUnit: string,
  units: UnitOption[]
): UnitConversion[] {
  return useMemo(() => {
    if (value === null || Number.isNaN(value)) return [];

    const current = units.find(u => u.value === currentUnit);
    if (!current?.conversionFactor) return [];

    return units.map(u => {
      const factor = u.conversionFactor ?? 1;
      const converted = convertBetweenUnits(value, current.conversionFactor!, factor);
      return { unit: u.value, label: u.label, formatted: formatWithSignificantFigures(converted) };
    });
  }, [value, currentUnit, units]);
}
