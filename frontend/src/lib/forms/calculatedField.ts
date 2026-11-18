// The value a calculated field stores. The formula runs in base units
// (see calculateFieldValue); the result is converted into calculate.unit,
// or a unit field's first listed unit, and a unit field stores it as
// { value, unit } like any other unit value.

import type { EvaluationContext, FormField } from './types';
import { calculateFieldValue } from './conditionalLogic';
import { fromBase } from './unitValues';

export type CalculatedValue = number | { value: number; unit: string };

export function computeCalculatedField(field: FormField, context: EvaluationContext): CalculatedValue | null {
  if (!field.calculate) return null;
  const base = calculateFieldValue(field.calculate.formula, field.calculate.dependencies, context);
  if (base === null) return null;

  if (field.type === 'unit') {
    const unit = field.calculate.unit ?? field.units?.[0]?.value;
    const value = fromBase(base, unit);
    return value === null ? null : { value, unit: unit as string };
  }
  return field.calculate.unit ? fromBase(base, field.calculate.unit) : base;
}

// True when the stored answer already holds this result: the same number, or
// the same { value, unit }.
export function sameCalculatedValue(stored: unknown, result: CalculatedValue): boolean {
  if (typeof result === 'number') return stored === result;
  const s = stored as { value?: unknown; unit?: unknown } | null | undefined;
  return typeof s === 'object' && s !== null && s.value === result.value && s.unit === result.unit;
}
