// One section's answers trimmed to the keys its steps accept. Steps and
// fields the schema does not have (removed, switched off or internal) are
// dropped, so a copied answer can never show up as an unknown field.
import { knownFieldKeys } from '@/lib/forms/knownFieldKeys';
import type { FormStep } from '@/lib/forms/types';
import type { StepData } from '@/lib/flows/types';

export function keepKnownAnswers(steps: readonly FormStep[], data: StepData): StepData {
  const known = knownFieldKeys(steps);
  const out: StepData = {};
  for (const [stepId, values] of Object.entries(data)) {
    const kept = Object.entries(values).filter(([key]) => known.has(`${stepId}.${key}`));
    if (kept.length > 0) out[stepId] = Object.fromEntries(kept);
  }
  return out;
}
