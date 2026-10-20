// Pure helpers for the repeatable group UI. A group value is an array of
// row objects keyed by child field id; these functions never mutate input.

import type { EvaluationContext, FormField } from './types';
import { groupLimits } from './groupValidation';
import { firstValue } from './rowEmpty';

export type Row = Record<string, any>;

// Rows shown on first render and after a draft restore: at least
// max(1, minRows) rows, padded with empty rows.
export function normalizeRows(field: FormField, value: unknown): Row[] {
  const stored = Array.isArray(value) ? value.map((row) => (row && typeof row === 'object' ? { ...row } : {})) : [];
  const { min } = groupLimits(field);
  const target = Math.max(1, min, stored.length);
  while (stored.length < target) stored.push({});
  return stored;
}

// The row's own values merged over the form data, so child showIf rules
// can read them as "row.<child id>".
export function rowContext(context: EvaluationContext, row: Row): EvaluationContext {
  return { ...context, formData: { ...context.formData, row } };
}

export function setChildInAllRows(rows: Row[], childId: string, value: unknown): Row[] {
  return rows.map((row) => ({ ...row, [childId]: value }));
}

export function sharedValue(rows: Row[], childId: string): unknown {
  return firstValue(rows, childId);
}

// The row-relative errors of one group, e.g. "rows[0].lot" -> "[0].lot".
export function rowErrorsFor(errors: Record<string, string>, fieldId: string): Record<string, string> {
  const prefix = `${fieldId}[`;
  return Object.fromEntries(
    Object.entries(errors)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, message]) => [key.slice(fieldId.length), message])
  );
}
