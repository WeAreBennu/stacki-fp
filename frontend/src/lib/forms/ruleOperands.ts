// The values a rule operand stands for, and the comparison of two operands.
// A blank operand (no answer yet) has no values: the rule is then skipped,
// since an empty answer is the required check's job, not a rule's.
import type { EvaluationContext } from './types';
import type { RuleOperand, RuleOperator } from './ruleTypes';
import { evaluateOperator } from './operators';
import { isUnitValue, numberOf, toComparable } from './unitValues';
import { resolveReference } from '@/lib/flows/scopedRefs';

type Quantifier = 'one' | 'any' | 'all';

export interface OperandValues {
  quantifier: Quantifier;
  values: unknown[];
}

export function isBlank(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (Array.isArray(value)) return value.length === 0;
  return isUnitValue(value) && numberOf(value.value) === null;
}

function childValues(ref: string, child: string, context: EvaluationContext): unknown[] {
  const rows = resolveReference(ref, context);
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => (row && typeof row === 'object' ? row[child] : undefined)).filter((v) => !isBlank(v));
}

const sumOf = (values: unknown[]): number => values.reduce<number>((total, v) => total + toComparable(v), 0);

// The sum of a list ref's filled values; none filled is blank.
function listTotal(ref: string, context: EvaluationContext): OperandValues | null {
  const list = resolveReference(ref, context);
  const values = Array.isArray(list) ? list.filter((v) => !isBlank(v)) : [];
  return values.length === 0 ? null : { quantifier: 'one', values: [sumOf(values)] };
}

export function operandValues(operand: RuleOperand, context: EvaluationContext): OperandValues | null {
  if ('value' in operand) {
    const value = operand.unit ? { value: operand.value, unit: operand.unit } : operand.value;
    return { quantifier: 'one', values: [value] };
  }
  if (!operand.aggregate) {
    const value = resolveReference(operand.ref, context);
    return isBlank(value) ? null : { quantifier: 'one', values: [value] };
  }
  if (operand.aggregate === 'total') return listTotal(operand.ref, context);
  const values = childValues(operand.ref, operand.child, context);
  if (values.length === 0) return null;
  if (operand.aggregate === 'sum') return { quantifier: 'one', values: [sumOf(values)] };
  return { quantifier: operand.aggregate, values };
}

function quantify(quantifier: Quantifier, values: unknown[], test: (value: unknown) => boolean): boolean {
  return quantifier === 'all' ? values.every(test) : values.some(test);
}

export function compareOperands(left: OperandValues, operator: RuleOperator, right: OperandValues): boolean {
  return quantify(left.quantifier, left.values, (l) =>
    quantify(right.quantifier, right.values, (r) => evaluateOperator(l, operator, r)),
  );
}
