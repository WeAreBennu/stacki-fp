// Internal (QP only) answers of a build sheet (#121). They are kept apart from
// the client's form_data (table build_sheet_internal_data, staff only), keyed
// by section path then step and field: { "build:<id>:<key>": { step: { field } } }.
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { sectionData, setSectionData } from '@/lib/flows/answers';
import { internalSteps } from '@/lib/forms/internalFields';
import { validateDraftData } from '@/lib/forms/submissionValidation';
import type { FormSchema } from '@/lib/forms/types';
import type { FlowAnswers, FlowDefinition, ModuleSchemas, Section, SectionPath, StepData } from '@/lib/flows/types';

export type InternalData = Record<string, StepData>;

// The sections of an order that have internal steps or fields, each carrying
// only those (for the staff editor and its validation).
export function internalSectionsOf(def: FlowDefinition, modules: ModuleSchemas, answers: FlowAnswers): Section[] {
  return resolveFlow(def, modules, answers)
    .map((section) => ({ ...section, steps: internalSteps(section.steps) }))
    .filter((section) => section.steps.length > 0);
}

// Shape, option and unit checks only: internal required fields never block,
// and QP may fill them in over several saves.
export function validateInternalData(sections: readonly Section[], data: InternalData): Record<string, string> {
  const byPath = new Map(sections.map((section) => [section.path as string, section]));
  const errors: Record<string, string> = {};
  for (const [path, values] of Object.entries(data)) {
    const section = byPath.get(path);
    if (!section) {
      errors[path] = `Unknown section: ${path}`;
      continue;
    }
    const result = validateDraftData({ steps: section.steps } as FormSchema, values);
    for (const [key, message] of Object.entries(result.errors)) errors[`${path}.${key}`] = message;
  }
  return errors;
}

// The client's answers with the internal values put in place, for staff views.
export function withInternalData(answers: FlowAnswers, data: InternalData): FlowAnswers {
  return Object.entries(data).reduce((out, [path, values]) => {
    const current = sectionData(out, path as SectionPath);
    const merged: StepData = { ...current };
    for (const [stepId, fields] of Object.entries(values)) merged[stepId] = { ...current[stepId], ...fields };
    return setSectionData(out, path as SectionPath, merged);
  }, answers);
}
