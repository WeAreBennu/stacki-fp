// Server and client validation for repeatable group fields.
// A group value is an array of row objects keyed by child field id. Rows
// where every child is empty are not stored and do not count toward minRows.

import type { FormField } from './types';
import { validateStepFields } from './stepValidation';

export const DEFAULT_MAX_ROWS = 25;

const isEmpty = (value: unknown) => value === undefined || value === null || value === '';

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
    const result = validateStepFields(children, row);
    for (const [childId, message] of Object.entries(result.errors)) {
      errors[`${key}[${index}].${childId}`] = message;
    }
  });

  return rows;
}
