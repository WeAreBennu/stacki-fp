// The answer keys a schema accepts, as "<step id>.<key>". Anything else in
// posted data is an unknown field (see submissionValidation.ts).
import type { FormField, FormStep } from './types';
import { toggleKeyOf } from './groupToggles';
import { unsureKeyOf } from './unsure';

// Keys a step may carry: its fields (an info block holds none), the toggle
// state of each group and the "not sure" choice of a field that offers it.
export function addKnownKeys(stepId: string, fields: readonly FormField[], knownKeys: Set<string>): void {
  for (const field of fields) {
    if (field.type === 'info') continue;
    knownKeys.add(`${stepId}.${field.id}`);
    if (field.type === 'group') knownKeys.add(`${stepId}.${toggleKeyOf(field.id)}`);
    if (field.allowUnsure) knownKeys.add(`${stepId}.${unsureKeyOf(field.id)}`);
  }
}

export function knownFieldKeys(steps: readonly FormStep[]): Set<string> {
  const knownKeys = new Set<string>();
  for (const step of steps) addKnownKeys(step.id, step.fields, knownKeys);
  return knownKeys;
}
