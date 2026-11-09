// Conditional logic engine
// Evaluates field and step visibility based on previous step data

import type { FieldCondition, EvaluationContext, ConditionGroup, ShowIfCondition, GroupCondition } from './types';
import { evaluateOperator } from './operators';
import { evaluateGroupCondition } from './groupConditions';
import { isUnitValue, numberOf, toBase } from './unitValues';
import { resolveReference } from '@/lib/flows/scopedRefs';
import { parseFormula, formulaRefs, evaluateFormula } from './formula';

export { evaluateOperator };

export function isConditionGroup(rule: FieldCondition | GroupCondition | ConditionGroup): rule is ConditionGroup {
  return 'logic' in rule && 'rules' in rule;
}

export function isGroupCondition(rule: FieldCondition | GroupCondition): rule is GroupCondition {
  return 'aggregate' in rule;
}

export function evaluateConditionGroup(group: ConditionGroup, context: EvaluationContext): boolean {
  const results = group.rules.map(rule =>
    isConditionGroup(rule) ? evaluateConditionGroup(rule, context) : evaluateCondition(rule, context)
  );

  return group.logic === 'OR' ? results.some(Boolean) : results.every(Boolean);
}

export function evaluateCondition(
  condition: FieldCondition | GroupCondition,
  context: EvaluationContext
): boolean {
  if (isGroupCondition(condition)) {
    return evaluateGroupCondition(condition, context);
  }

  const { field, operator, value } = condition;

  const fieldValue = resolveReference(field, context);

  if (fieldValue === undefined) {
    return false;
  }

  return evaluateOperator(fieldValue, operator, value);
}

export function evaluateConditions(
  conditions: ShowIfCondition | undefined,
  context: EvaluationContext
): boolean {
  if (!conditions) {
    return true; // No conditions means always visible
  }

  if (Array.isArray(conditions)) {
    if (conditions.length === 0) return true;
    // Legacy shape: a flat list is implicitly AND-combined
    return conditions.every(condition => evaluateCondition(condition, context));
  }

  return evaluateConditionGroup(conditions, context);
}

export function shouldShowField(
  field: { showIf?: ShowIfCondition },
  context: EvaluationContext
): boolean {
  return evaluateConditions(field.showIf, context);
}

export function shouldShowStep(
  step: { showIf?: ShowIfCondition },
  context: EvaluationContext
): boolean {
  return evaluateConditions(step.showIf, context);
}

// Calculate a field's value from its formula. References resolve like
// condition fields (formData or the flow scope); the result is null while
// any of them, or any listed dependency, has no number yet.
export function calculateFieldValue(
  formula: string,
  dependencies: string[],
  context: EvaluationContext
): number | null {
  try {
    const tree = parseFormula(formula);
    const refs = new Set([...dependencies, ...formulaRefs(tree)]);
    const values = new Map<string, number>();

    for (const ref of refs) {
      const value = resolveReference(ref, context);
      if (value === undefined || value === null) return null;

      // Unit fields ({ value, unit }) enter the formula in their family base unit.
      const n = isUnitValue(value) ? toBase(value) : numberOf(value);
      if (n === null) return null;
      values.set(ref, n);
    }

    // Every reference in the tree was resolved above.
    return evaluateFormula(tree, ref => values.get(ref) as number);
  } catch (error) {
    console.error('Formula evaluation error:', error);
    return null;
  }
}
