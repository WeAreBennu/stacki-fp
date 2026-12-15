// One section's answers trimmed to what its steps accept. Steps and fields
// the schema does not have (removed, switched off or internal) are dropped,
// so a copied answer can never show up as an unknown field, and so is an
// answer left over from when its field had another type.
import { fitsFieldShape } from '@/lib/flows/duplicate/fitsFieldShape';
import { knownFieldKeys } from '@/lib/forms/knownFieldKeys';
import type { FormField, FormStep } from '@/lib/forms/types';
import type { StepData } from '@/lib/flows/types';

function fieldsByKey(steps: readonly FormStep[]): Map<string, FormField> {
  return new Map(steps.flatMap((step) => step.fields.map((field) => [`${step.id}.${field.id}`, field] as const)));
}

export function keepKnownAnswers(steps: readonly FormStep[], data: StepData): StepData {
  const known = knownFieldKeys(steps);
  const fields = fieldsByKey(steps);
  // Toggle and "not sure" keys are known but belong to no field of their own.
  const keeps = (key: string, value: unknown) => {
    const field = fields.get(key);
    return known.has(key) && (!field || fitsFieldShape(field, value));
  };
  const out: StepData = {};
  for (const [stepId, values] of Object.entries(data)) {
    const kept = Object.entries(values).filter(([key, value]) => keeps(`${stepId}.${key}`, value));
    if (kept.length > 0) out[stepId] = Object.fromEntries(kept);
  }
  return out;
}
