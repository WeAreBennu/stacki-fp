import { describe, it, expect } from 'vitest';
import { convertBetweenUnits, formatWithSignificantFigures } from '@/lib/forms/unitConversions';

describe('convertBetweenUnits', () => {
  it('converts 100 microns to mils using microns-based conversion factors', () => {
    // 1 mil = 25.4 microns
    expect(convertBetweenUnits(100, 1, 25.4)).toBeCloseTo(3.937, 3);
  });

  it('converts 100 microns to millimeters', () => {
    expect(convertBetweenUnits(100, 1, 1000)).toBeCloseTo(0.1, 5);
  });

  it('is the identity when converting a unit to itself', () => {
    expect(convertBetweenUnits(42, 1000, 1000)).toBe(42);
  });
});

describe('formatWithSignificantFigures', () => {
  it('formats to the requested number of significant figures', () => {
    expect(formatWithSignificantFigures(3.937007874, 4)).toBe('3.937');
  });

  it('trims trailing zeros produced by fixed precision', () => {
    expect(formatWithSignificantFigures(0.1, 4)).toBe('0.1');
    expect(formatWithSignificantFigures(100, 4)).toBe('100');
  });

  it('formats zero as "0"', () => {
    expect(formatWithSignificantFigures(0, 4)).toBe('0');
  });

  it('leaves an already-whole-number-precision value with no decimal point untouched', () => {
    expect(formatWithSignificantFigures(1234, 4)).toBe('1234');
  });
});
