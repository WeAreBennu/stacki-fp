// The visible steps of a runner page, each with the data and evaluation
// context it renders and validates against, and the check run on Next.
// Pure: reads its arguments only.
import { sectionData } from '@/lib/flows/answers';
import { isItarOrder } from '@/lib/flows/itar';
import { linkedSectionData } from '@/lib/flows/sectionLinks';
import { pendingLinkErrors } from '@/lib/forms/linkedFields';
import type { FlowPage } from '@/lib/flows/pages';
import type { FlowAnswers, Section, StepData } from '@/lib/flows/types';
import { shouldShowField, shouldShowStep } from '@/lib/forms/conditionalLogic';
import { validateGroupFields } from '@/lib/forms/groupRules';
import { groupEntryErrors } from '@/lib/forms/groupValidation';
import { toggleKeyOf, type ToggleState } from '@/lib/forms/groupToggles';
import { validateStepFields } from '@/lib/forms/stepValidation';
import type { EvaluationContext, FormStep } from '@/lib/forms/types';
import { evaluateStepRules } from '@/lib/forms/rules';
import type { RuleResult } from '@/lib/forms/ruleTypes';

export interface PageStep {
  // "<section path>/<step id>": unique on the page, and the key for its errors.
  key: string;
  section: Section;
  step: FormStep;
  data: StepData;
  context: EvaluationContext;
}

// Errors per page step key, then per field id.
export type PageErrors = Record<string, Record<string, string>>;

function sectionSteps(section: Section, answers: FlowAnswers, formId: string): PageStep[] {
  // Linked fields show their source; a value the user typed stays until confirmed.
  const data = linkedSectionData(section.steps, sectionData(answers, section.path), section.scope, false);
  const contextAt = (index: number): EvaluationContext => ({
    formData: data, currentStep: index, formId, scope: section.scope,
  });
  return section.steps
    .map((step, index) => ({ key: `${section.path}/${step.id}`, section, step, data, context: contextAt(index) }))
    // A section always shows its first step, as the step-by-step runner did.
    .filter((entry, index) => index === 0 || shouldShowStep(entry.step, entry.context));
}

export function pageSteps(page: Pick<FlowPage, 'sections'>, answers: FlowAnswers, formId: string): PageStep[] {
  return page.sections.flatMap((section) => sectionSteps(section, answers, formId));
}

function stepErrors({ step, data, context }: PageStep): Record<string, string> {
  const fields = step.fields.filter((field) => shouldShowField(field, context));
  const stepData = data[step.id] ?? {};
  return {
    ...validateStepFields(fields, stepData, { skipFileRequired: isItarOrder(context.scope) }).errors,
    ...validateGroupFields(fields, stepData, data),
    ...pendingLinkErrors(fields, stepData, context),
  };
}

export function validatePageSteps(steps: readonly PageStep[]): PageErrors {
  const errors: PageErrors = {};
  for (const entry of steps) {
    const found = stepErrors(entry);
    if (Object.keys(found).length > 0) errors[entry.key] = found;
  }
  return errors;
}

// Live entry errors shown as the user types: value constraints (min, max,
// unit limits, pattern) and pending links, without flagging blank required fields.
export function validatePageEntryErrors(steps: readonly PageStep[]): PageErrors {
  const errors: PageErrors = {};
  for (const { key, step, data, context } of steps) {
    const fields = step.fields.filter((field) => shouldShowField(field, context));
    const stepData = data[step.id] ?? {};
    const found = {
      ...validateStepFields(fields, stepData, { skipRequired: true }).errors,
      ...Object.assign({}, ...fields.filter((field) => field.type === 'group').map((field) =>
        groupEntryErrors(field, stepData[field.id], field.id, stepData[toggleKeyOf(field.id)] as ToggleState | undefined, data))),
      ...pendingLinkErrors(fields, stepData, context),
    };
    if (Object.keys(found).length > 0) errors[key] = found;
  }
  return errors;
}

// Rule results per page step key, recomputed as the user types.
export function pageRuleResults(steps: readonly PageStep[]): Record<string, RuleResult[]> {
  return Object.fromEntries(steps.map((entry) => [entry.key, evaluateStepRules(entry.step, entry.context)]));
}

// The first page with a linked field whose new source value the user has not
// confirmed yet. The server would store the source value, so submit waits.
export function firstPageWithPendingLink(pages: readonly FlowPage[], answers: FlowAnswers, formId: string): FlowPage | undefined {
  return pages.find((page) =>
    pageSteps(page, answers, formId).some((entry) => {
      const fields = entry.step.fields.filter((field) => shouldShowField(field, entry.context));
      return Object.keys(pendingLinkErrors(fields, entry.data[entry.step.id] ?? {}, entry.context)).length > 0;
    }),
  );
}
