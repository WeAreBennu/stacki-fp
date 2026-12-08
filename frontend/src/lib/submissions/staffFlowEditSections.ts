// A flow submission's resolved sections, with real FormStep/FormField
// definitions and scope, for the admin's editable form-data view (#251).
// Separate from flowSectionsView, which collapses the same sections into
// display-only {key, label, value} rows for the read-only view.
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type { FlowAnswers, ModuleSchemas, Section } from '@/lib/flows/types';

export function flowEditSectionsOf(modules: ModuleSchemas, answers: FlowAnswers): Section[] {
  return resolveFlow(BUILD_SHEET_FLOW, modules, answers);
}
