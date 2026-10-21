// Group-level rules over the stored rows (validation.sumOf and
// validation.rows), and the client step check that runs them with the row
// checks of groupValidation.ts. Errors are keyed like the server.

import type { FormField } from './types';
import { evaluateGroupCondition } from './groupConditions';
import { validateGroupRows } from './groupValidation';
import { toggleKeyOf } from './groupToggles';
import { toComparable } from './unitValues';

type Rows = Array<Record<string, any>>;
type FormData = Record<string, Record<string, any>>;

// Client-side step check for every group field in a step. Returns errors
// keyed "<group id>" for counts and rules, "<group id>[i].<child>" for rows,
// and "<group id>[shared].<child>" for shared values. `formData` is the
// whole form, for child showIf rules that read other steps.
export function validateGroupFields(
  fields: FormField[],
  stepData: Record<string, any>,
  formData: FormData = {}
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.type === 'group') {
      const state = stepData[toggleKeyOf(field.id)];
      const rows = validateGroupRows(field, stepData[field.id], field.id, errors, state, formData);
      validateGroupRules(field, rows, field.id, errors, stepData);
    }
  }
  return errors;
}

// All group-level rules on the rows. The first failing rule sets the error.
export function validateGroupRules(
  field: FormField,
  rows: Rows,
  key: string,
  errors: Record<string, string>,
  stepData: Record<string, any>
): void {
  validateGroupSum(field, rows, key, errors, stepData);
  validateGroupRowRules(field, rows, key, errors);
}

// validation.rows: each rule is a row condition that must hold over the rows.
// The rows are passed as a one-group context under a private step name.
const ROWS_STEP = '_rows';

export function validateGroupRowRules(field: FormField, rows: Rows, key: string, errors: Record<string, string>): void {
  const context = { formData: { [ROWS_STEP]: { [field.id]: rows } }, currentStep: 0 };
  for (const rule of field.validation?.rows ?? []) {
    const holds = evaluateGroupCondition(
      { field: `${ROWS_STEP}.${field.id}`, aggregate: rule.aggregate, operator: rule.operator, value: rule.value },
      context
    );
    if (!holds && !errors[key]) {
      errors[key] = rule.message || `${field.label} does not meet its row rule`;
    }
  }
}

// validation.sumOf: the sum of a child over the rows must equal the value of
// another field in the same step. An empty reference never matches.
export function validateGroupSum(
  field: FormField,
  rows: Rows,
  key: string,
  errors: Record<string, string>,
  stepData: Record<string, any>
): void {
  const rule = field.validation?.sumOf;
  if (!rule) return;
  const sum = rows.reduce((total, row) => {
    const n = toComparable(row[rule.child]);
    return total + (row[rule.child] === undefined || row[rule.child] === '' || Number.isNaN(n) ? 0 : n);
  }, 0);
  const target = stepData[rule.equalsField];
  const matches = target !== undefined && target !== null && target !== '' && sum === toComparable(target);
  if (!matches) {
    errors[key] = `${field.label} must add up to ${rule.equalsField}`;
  }
}
