// Validates one section of an order. Services has no schema of its own, so its
// rules are checked here; every other section runs its pinned steps.
import { sectionData } from '@/lib/flows/answers';
import { buildNameError } from '@/lib/flows/builds';
import { pruneHidden } from '@/lib/flows/pruneHidden';
import { linkedSectionData } from '@/lib/flows/sectionLinks';
import type { FlowAnswers, Section, StepData } from '@/lib/flows/types';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import type { FormSchema } from '@/lib/forms/types';
import type { RuleResult } from '@/lib/forms/ruleTypes';

export interface SectionValidation {
  errors: Record<string, string>;
  data: StepData;
  // Rule warnings, keyed "<step id>.<field key>"; they never block.
  warnings: RuleResult[];
}

export function servicesErrors(answers: FlowAnswers): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!answers.services.waferPrep && answers.builds.length === 0) {
    errors['services.order'] = 'Choose wafer prep or at least one assembly build';
  }
  for (const build of answers.builds) {
    const nameError = buildNameError(answers, build.id);
    if (nameError) errors[`builds.${build.id}.name`] = nameError;
    if (build.dieArrival === null) {
      errors[`builds.${build.id}.dieArrival`] = 'Choose how the die arrive';
    } else if (build.dieArrival === 'wafer_prep' && !answers.services.waferPrep) {
      errors[`builds.${build.id}.dieArrival`] = 'Wafer prep is not selected';
    }
  }
  return errors;
}

export function validateSection(section: Section, answers: FlowAnswers): SectionValidation {
  if (section.path === 'services') {
    return { errors: servicesErrors(answers), data: {}, warnings: [] };
  }
  // Linked fields always store their source's value once it has one.
  const formData = linkedSectionData(section.steps, sectionData(answers, section.path), section.scope, true);
  const pruned = pruneHidden(section.steps, formData, {
    formData,
    currentStep: 0,
    scope: section.scope,
  });
  const result = validateSubmission(
    { steps: section.steps } as FormSchema,
    pruned,
    section.scope,
  );
  return { errors: result.errors, data: result.data, warnings: result.warnings };
}
