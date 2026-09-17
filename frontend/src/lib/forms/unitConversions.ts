// Unit conversion engine
// conversionFactor on a UnitOption means "how many of the field's base unit
// equal 1 of this unit" (e.g. um=1, mm=1000, mil=25.4 - matches the
// convention already used by UnitOption.conversionFactor and exampleSchema)

import type { UnitOption } from './types';

export function convertBetweenUnits(value: number, fromFactor: number, toFactor: number): number {
  return (value * fromFactor) / toFactor;
}

export function formatWithSignificantFigures(value: number, sigFigs = 4): string {
  const fixed = value.toPrecision(sigFigs);
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
}

// Common semiconductor length units, microns-based (acceptance criterion:
// "Support for common semiconductor units")
export const STANDARD_LENGTH_UNITS: UnitOption[] = [
  { label: 'Nanometers', value: 'nm', conversionFactor: 0.001 },
  { label: 'Microns', value: 'um', conversionFactor: 1 },
  { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
  { label: 'Millimeters', value: 'mm', conversionFactor: 1000 },
  { label: 'Inches', value: 'in', conversionFactor: 25400 },
];
