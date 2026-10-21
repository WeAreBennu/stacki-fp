// Stored unit field values ({ value, unit }) as numbers in a common base.
// A value without a number, without a unit or with a unit the catalog does
// not know has no base amount: callers treat it as missing, never as NaN.

import { catalogUnit } from './unitCatalog';

export interface UnitValue {
  value: unknown;
  unit: string;
}

export function isUnitValue(value: unknown): value is UnitValue {
  return typeof value === 'object' && value !== null && 'value' in value && 'unit' in value;
}

export function numberOf(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export function toBase(value: UnitValue): number | null {
  const n = numberOf(value.value);
  const unit = catalogUnit(value.unit);
  return n === null || !unit ? null : n * unit.factor;
}

// Rounded to 12 significant figures so 0.1 + 0.2 shows as 0.3.
export function fromBase(base: number, unit: string | undefined): number | null {
  const target = catalogUnit(unit);
  return target ? Number((base / target.factor).toPrecision(12)) : null;
}

// The number a comparison or a sum uses: a unit value in its base unit,
// anything else as Number() reads it.
export function toComparable(value: unknown): number {
  if (isUnitValue(value)) return toBase(value) ?? NaN;
  return Number(value);
}
