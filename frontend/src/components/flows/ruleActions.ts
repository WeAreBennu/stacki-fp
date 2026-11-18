// Carries out the action on a rule message: switch a service on (through the
// same path as the services page) or open another section.
import { changeWaferPrep, type Confirm } from '@/components/flows/serviceChanges';
import type { RuleAction } from '@/lib/forms/ruleTypes';
import type { FlowAnswers, SectionPath } from '@/lib/flows/types';

export interface RuleActionOutcome {
  answers: FlowAnswers;
  jumpTo?: SectionPath;
}

export async function applyRuleAction(
  action: RuleAction,
  answers: FlowAnswers,
  confirm: Confirm,
): Promise<RuleActionOutcome> {
  if (action.kind === 'addService') return { answers: await changeWaferPrep(answers, true, confirm) };
  return { answers, jumpTo: action.section };
}
