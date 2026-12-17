// Evaluates a plain field-to-field rule against sample values for the builder's
// inline rule tester, reusing the shared operand comparator and unit catalog.
import { compareOperands } from './ruleOperands';
import type { FieldRule, RuleOperand, RuleOperator, RuleSeverity } from './ruleTypes';
import { catalogUnit, unitFamilyOf } from './unitCatalog';

export interface RuleTestInput {
  sourceValue: string;
  sourceUnit?: string;
  sourceIsUnit?: boolean;
  targetValue: string;
  targetUnit?: string;
  targetIsUnit?: boolean;
}

export type RuleTestOutcome =
  | { status: 'incomplete'; reason: string }
  | { status: 'invalid'; reason: string }
  | { status: 'pass'; summary: string }
  | { status: 'fail'; severity: RuleSeverity; message: string };

const NUMERIC_OPERATORS = new Set<RuleOperator>(['gt', 'gte', 'lt', 'lte']);

const isPlainRef = (operand: RuleOperand | undefined): boolean =>
  operand !== undefined && 'ref' in operand && operand.aggregate === undefined;

export function isEditableFieldRule(rule: FieldRule): boolean {
  return (rule.left === undefined || isPlainRef(rule.left)) && isPlainRef(rule.right);
}

type ParsedOperand = { ok: true; value: unknown; unit?: string } | { ok: false; reason: string };

function parseSample(raw: string, unit: string | undefined, isUnit: boolean | undefined, numericOnly: boolean): ParsedOperand {
  const trimmed = raw.trim();
  if (isUnit) {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return { ok: false, reason: 'Enter a valid number for each unit field.' };
    if (!catalogUnit(unit)) return { ok: false, reason: 'Choose a supported unit for each unit field.' };
    return { ok: true, value: { value: num, unit }, unit };
  }
  if (numericOnly) {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return { ok: false, reason: 'Enter a valid number for this comparison.' };
    return { ok: true, value: num };
  }
  return { ok: true, value: trimmed };
}

export function evaluateRuleSample(
  operator: RuleOperator,
  severity: RuleSeverity,
  message: string,
  input: RuleTestInput,
): RuleTestOutcome {
  if (!input.sourceValue.trim() || !input.targetValue.trim()) {
    return { status: 'incomplete', reason: 'Enter both sample values to test this rule.' };
  }

  const numericOnly = NUMERIC_OPERATORS.has(operator);
  const left = parseSample(input.sourceValue, input.sourceUnit, input.sourceIsUnit, numericOnly);
  if (!left.ok) return { status: 'invalid', reason: left.reason };
  const right = parseSample(input.targetValue, input.targetUnit, input.targetIsUnit, numericOnly);
  if (!right.ok) return { status: 'invalid', reason: right.reason };

  if (left.unit && right.unit && unitFamilyOf(left.unit) !== unitFamilyOf(right.unit)) {
    return { status: 'invalid', reason: `Cannot compare ${left.unit} and ${right.unit} (different unit families).` };
  }

  const passed = compareOperands(
    { quantifier: 'one', values: [left.value] },
    operator,
    { quantifier: 'one', values: [right.value] },
  );
  if (passed) return { status: 'pass', summary: 'Rule passes for these sample values.' };
  return { status: 'fail', severity, message: message.trim() || 'Rule fails for these sample values.' };
}
