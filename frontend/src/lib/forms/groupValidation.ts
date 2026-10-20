// Server and client validation for repeatable group fields.
// A group value is an array of row objects keyed by child field id. Rows
// where every child is empty are not stored and do not count toward minRows.

import type { FormField } from './types';
import { validateStepFields } from './stepValidation';
import { checkOptionMembership } from './optionMembership';

export const DEFAULT_MAX_ROWS = 25;

const isEmpty = (value: unknown) => value === undefined || value === null || value === '';
const isPlainObject = (value: unknown): value is Record<string, any> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export function isRowEmpty(row: unknown): boolean {
  if (!row || typeof row !== 'object') return true;
  return Object.values(row as Record<string, unknown>).every(isEmpty);
}

// Drops empty rows. A non-array value (missing or malformed) is no rows.
export function stripEmptyRows(value: unknown): Array<Record<string, any>> {
  if (!Array.isArray(value)) return [];
  return value.filter((row) => !isRowEmpty(row)) as Array<Record<string, any>>;
}

export function groupLimits(field: FormField): { min: number; max: number } {
  return { min: field.minRows ?? 0, max: field.maxRows ?? DEFAULT_MAX_ROWS };
}

// Validates the rows of one group. Row errors are keyed
// "<key>[<row index>].<child id>"; count errors are keyed "<key>".
// Returns the non-empty rows, which is what gets stored.
export function validateGroupRows(
  field: FormField,
  value: unknown,
  key: string,
  errors: Record<string, string>
): Array<Record<string, any>> {
  const rows = stripEmptyRows(value);
  const { min, max } = groupLimits(field);
  const children = field.children ?? [];

  if (rows.length < min) {
    errors[key] = `${field.label} needs at least ${min} row${min === 1 ? '' : 's'}`;
  } else if (rows.length > max) {
    errors[key] = `${field.label} allows at most ${max} rows`;
  }

  rows.forEach((row, index) => {
    for (const child of children) {
      checkOptionMembership(child, row[child.id], errors, `${key}[${index}].${child.id}`);
    }
    const result = validateStepFields(children, row);
    for (const [childId, message] of Object.entries(result.errors)) {
      errors[`${key}[${index}].${childId}`] = message;
    }
  });

  return rows;
}

// Client-side step check for every group field in a step. Returns errors
// keyed like the server: "<group id>" for counts, "<group id>[i].<child>"
// for rows.
export function validateGroupFields(fields: FormField[], stepData: Record<string, any>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.type === 'group') validateGroupRows(field, stepData[field.id], field.id, errors);
  }
  return errors;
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
