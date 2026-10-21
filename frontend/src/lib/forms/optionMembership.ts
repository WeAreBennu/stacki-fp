// Checks that a submitted value uses only the choices a field offers:
// select/radio/checkbox options, and the units of a unit field.

import type { FormField } from './types';

export function checkOptionMembership(
  field: FormField,
  value: unknown,
  errors: Record<string, string>,
  key: string
): void {
  if (value === undefined || value === null || value === '') return;

  if (field.options && field.options.length > 0) {
    const allowed = new Set(field.options.map((o) => o.value));
    const values = Array.isArray(value) ? value : [value];
    if (values.some((v) => !allowed.has(v))) {
      errors[key] = `${field.label} has an invalid value`;
      return;
    }
  }

  if (field.type === 'unit' && typeof value === 'object' && (value as { unit?: unknown }).unit !== undefined) {
    const allowedUnits = new Set((field.units ?? []).map((u) => u.value));
    if (!allowedUnits.has((value as { unit: unknown }).unit as string)) {
      errors[key] = `${field.label} has an invalid value`;
    }
  }
}
