// Cross-field rules (#26) and their severity (#118). A rule sits on a module
// step and states what must hold; its message shows on the anchor field when
// it does not. Type-only module.
import type { ShowIfCondition } from './types';

export type RuleOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte';
// error: blocks submit. review: the client may submit, and QP is asked to
// review the submission (numbers that do not add up). warning: guidance only.
export type RuleSeverity = 'error' | 'review' | 'warning';

// A field reference reads one value (same syntax as showIf refs). With an
// aggregate it reads a group's rows: "sum" adds a child up, "any" / "all"
// hold when some / every filled row's child satisfies the comparison.
// With aggregate "total" the ref reads a list ("builds.<key>.<step>.<field>",
// one value per build) and stands for its sum.
export type RuleOperand =
  | { ref: string; aggregate?: undefined }
  | { ref: string; aggregate: 'any' | 'all' | 'sum'; child: string }
  | { ref: string; aggregate: 'total'; child?: undefined }
  | { value: number | string; unit?: string };

export type RuleAction =
  | { kind: 'addService'; service: 'waferPrep'; label: string }
  | { kind: 'goTo'; section: 'start' | 'furnished' | 'waferPrep'; field?: string; label: string };

export interface FieldRule {
  // Stable id: stored with submission warnings and edited in the builder.
  id: string;
  // Field id in the step, or "<group id>.<child id>" for a rule checked per
  // row (its operands may then read "row.<child id>").
  field: string;
  // Defaults to the anchor field itself.
  left?: RuleOperand;
  operator: RuleOperator;
  right: RuleOperand;
  // Only checked when this holds.
  when?: ShowIfCondition;
  severity: RuleSeverity;
  message: string;
  action?: RuleAction;
}

// A rule that did not hold. `key` is the field id, or "<group>[i].<child>"
// for a row rule, the same keys the step's field errors use.
export interface RuleResult {
  ruleId: string;
  key: string;
  severity: RuleSeverity;
  message: string;
  action?: RuleAction;
}
