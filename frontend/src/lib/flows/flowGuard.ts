// Guards module edits: reports the fields the build sheet flow depends on that a change would break.
import type { FlowDefinition, GuardedField } from '@/lib/flows/types';
import type { FormStep } from '@/lib/forms/types';

export { scopedRefsOf } from '@/lib/flows/flowRefs';

export interface GuardViolation {
  stepId: string;
  fieldId: string;
  label: string;
  reason: 'missing' | 'type' | 'option';
  option?: string;
}

function violationsFor(guard: GuardedField, steps: FormStep[]): GuardViolation[] {
  const base = { stepId: guard.stepId, fieldId: guard.fieldId, label: guard.label };
  const field = steps.find((s) => s.id === guard.stepId)?.fields.find((f) => f.id === guard.fieldId);
  if (!field) return [{ ...base, reason: 'missing' }];
  const out: GuardViolation[] = [];
  if (field.type !== guard.type) out.push({ ...base, reason: 'type' });
  for (const value of guard.optionValues ?? []) {
    if (!(field.options ?? []).some((o) => o.value === value)) {
      out.push({ ...base, reason: 'option', option: value });
    }
  }
  return out;
}

export function checkFlowGuard(def: FlowDefinition, slug: string, steps: FormStep[]): GuardViolation[] {
  return def.guarded.filter((g) => g.module === slug).flatMap((g) => violationsFor(g, steps));
}

export function formatGuardViolations(violations: GuardViolation[]): string {
  const list = violations.map((v) => `${v.label} (${v.stepId}.${v.fieldId})`).join(', ');
  return `Used by the build sheet flow: ${list}`;
}
