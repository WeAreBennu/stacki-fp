// A section's data with its linked fields filled from their sources (see
// linkedFields.ts). The server confirms every link; the runner keeps a value
// the user typed until they agree to replace it.
import { applyLinks } from '@/lib/forms/linkedFields';
import type { FormStep } from '@/lib/forms/types';
import type { FlowScope, StepData } from '@/lib/flows/types';

const hasLinks = (step: FormStep): boolean => step.fields.some((field) => field.linkedTo);

export function linkedSectionData(
  steps: readonly FormStep[],
  data: StepData,
  scope: FlowScope,
  confirmed: boolean,
): StepData {
  let out = data;
  for (const step of steps.filter(hasLinks)) {
    out = { ...out, [step.id]: applyLinks(step, { formData: out, currentStep: 0, scope }, confirmed) };
  }
  return out;
}
