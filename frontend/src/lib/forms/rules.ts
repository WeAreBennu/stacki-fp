// Checks a step's cross-field rules (ruleTypes.ts). The same code runs in the
// runner as the user types and on the server at submit. A rule is skipped
// when its anchor field (or row child) is hidden, its `when` does not hold,
// or an operand has no answer yet.
import type { EvaluationContext, FormField, FormStep } from './types';
import type { FieldRule, RuleResult } from './ruleTypes';
import { evaluateConditions, shouldShowField } from './conditionalLogic';
import { compareOperands, operandValues } from './ruleOperands';
import { rowContext } from './groupRows';
import { isRowEmpty } from './rowEmpty';

function resultOf(rule: FieldRule, key: string): RuleResult {
  const { id, severity, message, action } = rule;
  return action ? { ruleId: id, key, severity, message, action } : { ruleId: id, key, severity, message };
}

// True when the rule holds or does not apply.
export function ruleHolds(rule: FieldRule, context: EvaluationContext, anchorRef: string): boolean {
  if (rule.when && !evaluateConditions(rule.when, context)) return true;
  const left = operandValues(rule.left ?? { ref: anchorRef }, context);
  const right = operandValues(rule.right, context);
  if (!left || !right) return true;
  return compareOperands(left, rule.operator, right);
}

function rowResults(
  stepId: string,
  group: FormField,
  childId: string,
  rule: FieldRule,
  context: EvaluationContext,
): RuleResult[] {
  const rows = context.formData[stepId]?.[group.id];
  if (!Array.isArray(rows)) return [];
  const child = group.children?.find((c) => c.id === childId);
  return rows.flatMap((row: Record<string, unknown>, index: number) => {
    if (isRowEmpty(row)) return [];
    const inRow = rowContext(context, row);
    if (child && !shouldShowField(child, inRow)) return [];
    return ruleHolds(rule, inRow, `row.${childId}`) ? [] : [resultOf(rule, `${group.id}[${index}].${childId}`)];
  });
}

function ruleResults(step: FormStep, rule: FieldRule, context: EvaluationContext): RuleResult[] {
  const [fieldId, childId] = rule.field.split('.');
  const field = step.fields.find((f) => f.id === fieldId);
  if (!field || !shouldShowField(field, context)) return [];
  if (childId) return rowResults(step.id, field, childId, rule, context);
  return ruleHolds(rule, context, `${step.id}.${fieldId}`) ? [] : [resultOf(rule, fieldId)];
}

export function evaluateStepRules(step: FormStep, context: EvaluationContext): RuleResult[] {
  return (step.rules ?? []).flatMap((rule) => ruleResults(step, rule, context));
}

// Error-severity results as field errors, keyed like the step's field errors.
// The first failing rule on a key wins.
export function ruleErrors(results: readonly RuleResult[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const result of results) {
    if (result.severity === 'error' && !(result.key in errors)) errors[result.key] = result.message;
  }
  return errors;
}
