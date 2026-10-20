// Server and client validation for repeatable group fields.
// A group value is an array of row objects keyed by child field id. Rows
// where every child is empty are not stored and do not count toward minRows.

import type { FormField } from './types';
import { validateStepFields } from './stepValidation';
import { checkOptionMembership } from './optionMembership';
import { activeChildIds, type ToggleState } from './groupToggles';
import { evaluateConditions } from './conditionalLogic';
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

// Validates the rows of one group. A child hidden by its showIf in a row is
// not checked in that row. Row errors are keyed
// "<key>[<row index>].<child id>"; count errors are keyed "<key>". A waived
// child is neither required nor stored. A shared child is checked once, on
// the shared value, keyed "<key>[shared].<child id>".
// Returns the non-empty rows, which is what gets stored.
export function validateGroupRows(
  field: FormField,
  value: unknown,
  key: string,
  errors: Record<string, string>,
  state?: ToggleState,
  formData: Record<string, Record<string, any>> = {}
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
    // A child showIf reads the row as "row.<child id>", like the renderer.
    const context = { formData: { ...formData, row }, currentStep: 0 };
    const shown = rowChildren.filter((child) => evaluateConditions(child.showIf, context));
    for (const child of shown) {
      checkOptionMembership(child, row[child.id], errors, `${key}[${index}].${child.id}`);
    }
    const result = validateStepFields(shown, row);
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
