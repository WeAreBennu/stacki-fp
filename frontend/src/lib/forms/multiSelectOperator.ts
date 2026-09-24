// Operator semantics for multi-select (checkbox group) values, which are
// stored as an array of checked option values. The rule editor saves a
// single option value, so eq/in/contains all mean "one of the checked items".

import type { ComparisonOperator } from './types';

export function toList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}

export function evaluateMultiSelectOperator(
  checked: unknown[],
  operator: ComparisonOperator,
  compareValue: unknown
): boolean | undefined {
  const anyChecked = toList(compareValue).some(v => checked.includes(v));

  switch (operator) {
    case 'eq':
    case 'in':
    case 'contains':
      return anyChecked;
    case 'neq':
      return !anyChecked;
    default:
      return undefined;
  }
}
