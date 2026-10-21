// Row toggle state of a group. It is stored as a sibling key in the step
// data, "<group id>__toggles": { [toggle id]: boolean }, so QP can see the
// recorded answer ("Wafer ID waived") on the record.

import type { FormField, FormSchema } from './types';

export const TOGGLES_SUFFIX = '__toggles';

export type ToggleState = Record<string, boolean>;

export const toggleKeyOf = (fieldId: string) => `${fieldId}${TOGGLES_SUFFIX}`;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

// Checks a stored toggle state: an object of known toggle ids to booleans.
// An absent state is valid (all toggles off).
export function validateToggleState(
  field: FormField,
  value: unknown,
  key: string,
  errors: Record<string, string>
): void {
  if (value === undefined || value === null) return;
  if (!isPlainObject(value)) {
    errors[key] = `${field.label} has an invalid toggle state`;
    return;
  }
  const known = new Set((field.rowToggles ?? []).map((toggle) => toggle.id));
  for (const [id, on] of Object.entries(value)) {
    if (!known.has(id)) {
      errors[`${key}.${id}`] = `Unknown field: ${key}.${id}`;
    } else if (typeof on !== 'boolean') {
      errors[`${key}.${id}`] = `${id} must be true or false`;
    }
  }
}

// The children switched off by checked toggles, by mode.
export function activeChildIds(field: FormField, state: ToggleState | undefined) {
  const waived = new Set<string>();
  const shared = new Set<string>();
  for (const toggle of field.rowToggles ?? []) {
    if (!state?.[toggle.id]) continue;
    (toggle.mode === 'waive' ? waived : shared).add(toggle.childId);
  }
  return { waived, shared };
}

// The label of every group toggle in a form, keyed by "<step>.<group>" and
// then by toggle id, so a stored toggle state can be shown in words.
export function toggleLabelsOf(schema: Pick<FormSchema, 'steps'>): Record<string, Record<string, string>> {
  const labels: Record<string, Record<string, string>> = {};
  for (const step of schema.steps) {
    for (const field of step.fields) {
      if (!field.rowToggles?.length) continue;
      labels[`${step.id}.${field.id}`] = Object.fromEntries(field.rowToggles.map((t) => [t.id, t.label]));
    }
  }
  return labels;
}
