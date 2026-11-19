// A plain sentence for a rule, as the builder lists it, e.g.
// "Die attach pad length must be greater than build.dieInfo.die.die_length (when a condition holds)".
import type { FormStep } from './types';
import type { FieldRule, RuleOperand, RuleOperator } from './ruleTypes';

const OPERATOR_WORDS: Record<RuleOperator, string> = {
  eq: 'equal to', neq: 'different from', gt: 'greater than', gte: 'at least', lt: 'less than', lte: 'at most',
};

const AGGREGATE_WORDS = { any: 'any row of', all: 'every row of', sum: 'the sum of' } as const;

function anchorLabel(rule: FieldRule, step: FormStep): string {
  const [fieldId, childId] = rule.field.split('.');
  const field = step.fields.find((f) => f.id === fieldId);
  const child = childId ? field?.children?.find((c) => c.id === childId) : undefined;
  const label = childId ? child?.label ?? childId : field?.label ?? fieldId;
  return childId ? `${label} (each row)` : label;
}

export function operandText(operand: RuleOperand): string {
  if ('value' in operand) return operand.unit ? `${operand.value} ${operand.unit}` : String(operand.value);
  if (!operand.aggregate) return operand.ref;
  if (operand.aggregate === 'total') return `the total over all builds of ${operand.ref}`;
  return `${AGGREGATE_WORDS[operand.aggregate]} ${operand.ref}.${operand.child}`;
}

export function describeRule(rule: FieldRule, step: FormStep): string {
  const left = rule.left ? operandText(rule.left) : anchorLabel(rule, step);
  const sentence = `${left} must be ${OPERATOR_WORDS[rule.operator]} ${operandText(rule.right)}`;
  const shown = rule.left ? `${sentence}, shown on ${anchorLabel(rule, step)}` : sentence;
  return rule.when ? `${shown} (only when its condition holds)` : shown;
}
