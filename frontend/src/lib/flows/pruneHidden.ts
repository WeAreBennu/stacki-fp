// Drops answers for hidden steps and hidden fields before a section is validated.
// Calculated fields are kept (the server recomputes them). Unknown steps and
// fields are kept so validateSubmission can still report them.
import { shouldShowField, shouldShowStep } from '@/lib/forms/conditionalLogic';
import type { EvaluationContext, FormStep } from '@/lib/forms/types';
import type { StepData } from '@/lib/flows/types';
import { unsureKeyOf } from '@/lib/forms/unsure';

function prunedStep(
  step: FormStep,
  stepData: Record<string, unknown>,
  context: EvaluationContext,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...stepData };
  for (const field of step.fields) {
    if (field.calculate) continue;
    if (shouldShowField(field, context)) continue;
    delete out[field.id];
    delete out[unsureKeyOf(field.id)];
  }
  return out;
}

export function pruneHidden(
  steps: FormStep[],
  data: StepData,
  context: EvaluationContext,
): StepData {
  const ctx: EvaluationContext = { ...context, formData: data };
  const byId = new Map(steps.map((step) => [step.id, step]));
  const out: StepData = {};
  for (const [stepId, stepData] of Object.entries(data)) {
    const step = byId.get(stepId);
    if (!step) {
      out[stepId] = stepData;
      continue;
    }
    const index = steps.indexOf(step);
    if (index !== 0 && !shouldShowStep(step, ctx)) continue;
    out[stepId] = prunedStep(step, stepData, ctx);
  }
  return out;
}
