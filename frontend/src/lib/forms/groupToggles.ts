// Row toggle state of a group. It is stored as a sibling key in the step
// data, "<group id>__toggles": { [toggle id]: boolean }, so QP can see the
// recorded answer ("Wafer ID waived") on the record.

import type { FormField } from './types';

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

// The stored state, read back as it was recorded (unknown ids dropped).
export function readToggleState(field: FormField, value: unknown): ToggleState {
  if (!isPlainObject(value)) return {};
  const state: ToggleState = {};
  for (const toggle of field.rowToggles ?? []) {
    if (typeof value[toggle.id] === 'boolean') state[toggle.id] = value[toggle.id] as boolean;
  }
  return state;
}
