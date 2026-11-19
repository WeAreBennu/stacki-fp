// Switched-off steps and fields (#123) are left out of new drafts: the runner
// and the submit check work from the active schema. Staff views of an order
// keep its pinned revision, so what it was filled with still shows.
import type { FormStep } from './types';

export function activeSteps(steps: readonly FormStep[]): FormStep[] {
  return steps
    .filter((step) => !step.disabled)
    .map((step) => (step.fields.some((f) => f.disabled) ? { ...step, fields: step.fields.filter((f) => !f.disabled) } : step));
}
