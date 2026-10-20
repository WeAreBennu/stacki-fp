// Comparison operators shared by plain field conditions and group
// aggregate conditions (anyRow, allRows, sumOf).

import type { ComparisonOperator } from './types';
import { evaluateMultiSelectOperator, toList } from './multiSelectOperator';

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
      return fieldValue === compareValue;

    case 'neq':
      return fieldValue !== compareValue;

    case 'gt':
      return Number(fieldValue) > Number(compareValue);

    case 'gte':
      return Number(fieldValue) >= Number(compareValue);

    case 'lt':
      return Number(fieldValue) < Number(compareValue);

    case 'lte':
      return Number(fieldValue) <= Number(compareValue);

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
