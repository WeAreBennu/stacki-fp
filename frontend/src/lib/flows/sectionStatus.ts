// Outline status for one section of a build sheet order, and whether the runner may jump ahead.
import { hasAnswers, sectionData } from '@/lib/flows/answers';
import { blockingSectionErrors } from '@/lib/flows/branching';
import { linkedSectionData } from '@/lib/flows/sectionLinks';
import { validateSection } from '@/lib/flows/validateSection';
import { shouldShowField, shouldShowStep } from '@/lib/forms/conditionalLogic';
import { hasRuleErrors } from '@/lib/forms/ruleNotices';
import { evaluateStepRules } from '@/lib/forms/rules';
import { validateStepFields } from '@/lib/forms/stepValidation';
import type { FlowAnswers, Section, SectionStatus } from '@/lib/flows/types';

function isAnswered(section: Section, answers: FlowAnswers): boolean {
  if (section.path === 'services') {
    return answers.services.waferPrep || answers.builds.length > 0;
  }
  return hasAnswers(sectionData(answers, section.path));
}

function hasErrors(section: Section, answers: FlowAnswers, branching?: ReadonlySet<string>): boolean {
  if (Object.keys(validateSection(section, answers).errors).length > 0) return true;
  return branching !== undefined && Object.keys(blockingSectionErrors(section, answers, branching)).length > 0;
}

// Value/tool-limit errors or cross-field error rules on entered values
// (excludes blank required fields so skipping ahead stays calm).
function hasEntryErrors(section: Section, answers: FlowAnswers): boolean {
  if (section.path === 'services') return false;
  const data = linkedSectionData(section.steps, sectionData(answers, section.path), section.scope, false);
  return section.steps.some((step, index) => {
    const context = { formData: data, currentStep: index, scope: section.scope };
    if (index > 0 && !shouldShowStep(step, context)) return false;
    const fields = step.fields.filter((field) => shouldShowField(field, context));
    const entry = validateStepFields(fields, data[step.id] ?? {}, { skipRequired: true }).errors;
    return Object.keys(entry).length > 0 || hasRuleErrors(evaluateStepRules(step, context));
  });
}

export function sectionStatus(
  section: Section,
  answers: FlowAnswers,
  showErrors: boolean,
  branching?: ReadonlySet<string>,
): SectionStatus {
  if (hasEntryErrors(section, answers)) return 'needs_attention';
  const invalid = hasErrors(section, answers, branching);
  if (showErrors && invalid) return 'needs_attention';
  if (!isAnswered(section, answers)) return 'not_started';
  if (!invalid) return 'complete';
  return 'in_progress';
}

// The outline opens every section Next can reach. Next stops on the services
// page (builds need a die arrival), so the sections after it open once
// services is valid, whatever state Start is in.
export function canJump(sections: Section[], answers: FlowAnswers): boolean {
  const services = sections.find((s) => s.path === 'services');
  return services !== undefined && !hasErrors(services, answers);
}
