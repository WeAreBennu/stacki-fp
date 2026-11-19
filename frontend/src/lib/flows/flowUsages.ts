// The build sheet flow's reads of a module field (#123): other modules'
// conditions, rules and links, listed in the flow's guarded fields.
import type { FieldReference } from '@/lib/forms/fieldReferences';
import type { FlowDefinition } from '@/lib/flows/types';

export function flowUsagesOf(def: FlowDefinition, slug: string, stepId: string, fieldId: string): FieldReference[] {
  return def.guarded
    .filter((g) => g.module === slug && g.stepId === stepId && g.fieldId === fieldId)
    .map(() => ({ kind: 'flow', by: 'The build sheet flow (other sections read it)', stepId, fieldId, ref: `${stepId}.${fieldId}` }));
}
