// Every field reference a rule reads: its `when` condition and its operands
// (a constant has none; the default left operand is the anchor itself).
import { isConditionGroup } from './conditionalLogic';
import type { ConditionGroup, FieldCondition, GroupCondition, ShowIfCondition } from './types';
import type { FieldRule, RuleOperand } from './ruleTypes';

type Condition = FieldCondition | GroupCondition | ConditionGroup;

function refsOfConditions(rules: readonly Condition[]): string[] {
  return rules.flatMap((rule) => (isConditionGroup(rule) ? refsOfConditions(rule.rules) : [rule.field]));
}

export function refsOfShowIf(showIf: ShowIfCondition | undefined): string[] {
  if (!showIf) return [];
  return refsOfConditions(Array.isArray(showIf) ? showIf : showIf.rules);
}

const refOfOperand = (operand: RuleOperand | undefined): string[] =>
  operand && 'ref' in operand ? [operand.ref] : [];

export function refsOfRule(rule: FieldRule): string[] {
  return [...refsOfShowIf(rule.when), ...refOfOperand(rule.left), ...refOfOperand(rule.right)];
}
