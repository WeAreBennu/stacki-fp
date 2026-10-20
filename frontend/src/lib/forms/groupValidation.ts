// Server and client validation for repeatable group fields.
// A group value is an array of row objects keyed by child field id. Rows
// where every child is empty are not stored and do not count toward minRows.

import type { FormField } from './types';
import { validateStepFields } from './stepValidation';
import { checkOptionMembership } from './optionMembership';
import { activeChildIds, toggleKeyOf, type ToggleState } from './groupToggles';
import { evaluateGroupCondition } from './groupConditions';
import { isEmptyValue, isRowEmpty } from './rowEmpty';

export const DEFAULT_MAX_ROWS = 25;

const isEmpty = isEmptyValue;
const isPlainObject = (value: unknown): value is Record<string, any> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export { isRowEmpty };

// Drops empty rows. A non-array value (missing or malformed) is no rows.
export function stripEmptyRows(value: unknown): Array<Record<string, any>> {
  if (!Array.isArray(value)) return [];
  return value.filter((row) => !isRowEmpty(row)) as Array<Record<string, any>>;
}

export function groupLimits(field: FormField): { min: number; max: number } {
  return { min: field.minRows ?? 0, max: field.maxRows ?? DEFAULT_MAX_ROWS };
}

const omitKeys = (row: Record<string, any>, keys: Set<string>) =>
  Object.fromEntries(Object.entries(row).filter(([k]) => !keys.has(k)));

// Validates the rows of one group. Row errors are keyed
// "<key>[<row index>].<child id>"; count errors are keyed "<key>". A waived
// child is neither required nor stored. A shared child is checked once, on
// the shared value, keyed "<key>[shared].<child id>".
// Returns the non-empty rows, which is what gets stored.
export function validateGroupRows(
  field: FormField,
  value: unknown,
  key: string,
  errors: Record<string, string>,
  state?: ToggleState
): Array<Record<string, any>> {
  const { waived, shared } = activeChildIds(field, state);
  const children = field.children ?? [];
  const rowChildren = children.filter((child) => !waived.has(child.id) && !shared.has(child.id));
  const rows = stripEmptyRows(value).map((row) => omitKeys(row, waived));
  const { min, max } = groupLimits(field);

  if (rows.length < min) {
    errors[key] = `${field.label} needs at least ${min} row${min === 1 ? '' : 's'}`;
  } else if (rows.length > max) {
    errors[key] = `${field.label} allows at most ${max} rows`;
  }

  rows.forEach((row, index) => {
    for (const child of rowChildren) {
      checkOptionMembership(child, row[child.id], errors, `${key}[${index}].${child.id}`);
    }
    const result = validateStepFields(rowChildren, row);
    for (const [childId, message] of Object.entries(result.errors)) {
      errors[`${key}[${index}].${childId}`] = message;
    }
  });

  for (const child of children.filter((c) => shared.has(c.id))) {
    const sharedValue = rows.find((row) => !isEmpty(row[child.id]))?.[child.id];
    const shapeKey = `${key}[shared].${child.id}`;
    checkOptionMembership(child, sharedValue, errors, shapeKey);
    const result = validateStepFields([child], { [child.id]: sharedValue });
    for (const message of Object.values(result.errors)) {
      errors[shapeKey] = message;
    }
  }

  return rows;
}

// Client-side step check for every group field in a step. Returns errors
// keyed like the server: "<group id>" for counts, "<group id>[i].<child>"
// for rows, and "<group id>[shared].<child>" for shared values.
export function validateGroupFields(fields: FormField[], stepData: Record<string, any>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.type === 'group') {
      const rows = validateGroupRows(field, stepData[field.id], field.id, errors, stepData[toggleKeyOf(field.id)]);
      validateGroupRules(field, rows, field.id, errors, stepData);
    }
  }
  return errors;
}

// All group-level rules on the rows: validation.sumOf and validation.rows.
// The first failing rule sets the group's error.
export function validateGroupRules(
  field: FormField,
  rows: Array<Record<string, any>>,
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

export function validateGroupRowRules(
  field: FormField,
  rows: Array<Record<string, any>>,
  key: string,
  errors: Record<string, string>
): void {
  const context = { formData: { [ROWS_STEP]: { [field.id]: rows } }, currentStep: 0 };
  for (const rule of field.validation?.rows ?? []) {
    const holds = evaluateGroupCondition(
      { field: `${ROWS_STEP}.${field.id}`, aggregate: rule.aggregate, operator: rule.operator, value: rule.value },
      context
    );
    if (!holds && !errors[key]) {
      errors[key] = rule.message ?? `${field.label} does not meet its row rule`;
    }
  }
}

// validation.sumOf: the sum of a child over the rows must equal the value of
// another field in the same step. An empty reference never matches.
export function validateGroupSum(
  field: FormField,
  rows: Array<Record<string, any>>,
  key: string,
  errors: Record<string, string>,
  stepData: Record<string, any>
): void {
  const rule = field.validation?.sumOf;
  if (!rule) return;
  const sum = rows.reduce((total, row) => {
    const n = Number(row[rule.child]);
    return total + (row[rule.child] === undefined || row[rule.child] === '' || Number.isNaN(n) ? 0 : n);
  }, 0);
  const target = stepData[rule.equalsField];
  const matches = target !== undefined && target !== null && target !== '' && sum === Number(target);
  if (!matches) {
    errors[key] = `${field.label} must add up to ${rule.equalsField}`;
  }
}

// Draft shape check: a list of row objects with known child ids and option
// values, at most maxRows rows. Incomplete and empty rows are allowed.
export function validateDraftGroup(
  field: FormField,
  value: unknown,
  key: string,
  errors: Record<string, string>
): void {
  if (value === undefined || value === null) return;
  if (!Array.isArray(value)) {
    errors[key] = `${field.label} must be a list of rows`;
    return;
  }

  const { max } = groupLimits(field);
  if (value.length > max) {
    errors[key] = `${field.label} allows at most ${max} rows`;
  }

  const children = new Map((field.children ?? []).map((child) => [child.id, child]));
  value.forEach((row, index) => {
    const rowKey = `${key}[${index}]`;
    if (!isPlainObject(row)) {
      errors[rowKey] = `${field.label} row ${index + 1} is invalid`;
      return;
    }
    for (const childId of Object.keys(row)) {
      const child = children.get(childId);
      if (!child) {
        errors[`${rowKey}.${childId}`] = `Unknown field: ${rowKey}.${childId}`;
        continue;
      }
      checkOptionMembership(child, row[childId], errors, `${rowKey}.${childId}`);
    }
  });
}
