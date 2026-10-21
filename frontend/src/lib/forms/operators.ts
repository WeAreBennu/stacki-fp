// Comparison operators shared by plain field conditions and group
// aggregate conditions (anyRow, allRows, sumOf). Unit values compare in
// their family base unit; a plain number against a unit field is read in
// that base unit (microns for length).

import type { ComparisonOperator } from './types';
import { evaluateMultiSelectOperator, toList } from './multiSelectOperator';
import { isUnitValue, toComparable } from './unitValues';

// Unit values are equal when they are the same amount in any units.
function sameValue(a: any, b: any): boolean {
  if (isUnitValue(a) || isUnitValue(b)) {
    const x = toComparable(a);
    return !Number.isNaN(x) && x === toComparable(b);
  }
  return a === b;
}

export function evaluateOperator(
  fieldValue: any,
  operator: ComparisonOperator,
  compareValue: any
): boolean {
  if (Array.isArray(fieldValue)) {
    const result = evaluateMultiSelectOperator(fieldValue, operator, compareValue);
    if (result !== undefined) return result;
  }

  switch (operator) {
    case 'eq':
      return sameValue(fieldValue, compareValue);

    case 'neq':
      return !sameValue(fieldValue, compareValue);

    case 'gt':
      return toComparable(fieldValue) > toComparable(compareValue);

    case 'gte':
      return toComparable(fieldValue) >= toComparable(compareValue);

    case 'lt':
      return toComparable(fieldValue) < toComparable(compareValue);

    case 'lte':
      return toComparable(fieldValue) <= toComparable(compareValue);

    case 'in':
      // The rule editor saves a single option value, not a list
      return toList(compareValue).includes(fieldValue);

    case 'contains':
      if (typeof fieldValue !== 'string') {
        return false;
      }
      return fieldValue.includes(String(compareValue));

    case 'regex':
      try {
        return new RegExp(String(compareValue)).test(String(fieldValue));
      } catch {
        return false;
      }

    default:
      console.warn(`Unknown operator: ${operator}`);
      return false;
  }
}
