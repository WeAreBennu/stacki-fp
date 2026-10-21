// Group aggregate conditions, usable in showIf:
//   anyRow  - some row's child matches the operator and value
//   allRows - every non-empty row's child matches
//   sumOf   - the sum of a numeric child over all rows compares to the value
// The condition is plain JSON: { field: "step.group", aggregate: { kind, child }, operator, value }.

import type { EvaluationContext, GroupCondition } from './types';
import { evaluateOperator } from './operators';
import { isRowEmpty } from './rowEmpty';
import { toComparable } from './unitValues';

// Unit values add up in their family base unit
const toNumber = (value: unknown) => {
  const n = toComparable(value);
  return value === '' || value === null || value === undefined || Number.isNaN(n) ? 0 : n;
};

export function groupRowsOf(condition: GroupCondition, context: EvaluationContext): Array<Record<string, any>> | null {
  const [stepId, fieldId] = condition.field.split('.');
  if (!stepId || !fieldId) return null;
  const rows = context.formData[stepId]?.[fieldId];
  return Array.isArray(rows) ? (rows as Array<Record<string, any>>) : null;
}

export function evaluateGroupCondition(condition: GroupCondition, context: EvaluationContext): boolean {
  const rows = groupRowsOf(condition, context);
  if (!rows) return false;
  const { kind, child } = condition.aggregate;
  const matches = (row: Record<string, any>) =>
    row[child] !== undefined && evaluateOperator(row[child], condition.operator, condition.value);

  switch (kind) {
    case 'anyRow':
      return rows.some(matches);
    case 'allRows': {
      const filled = rows.filter((row) => !isRowEmpty(row));
      return filled.length > 0 && filled.every(matches);
    }
    case 'sumOf': {
      const sum = rows.reduce((total, row) => total + toNumber(row[child]), 0);
      return evaluateOperator(sum, condition.operator, condition.value);
    }
    default:
      return false;
  }
}
