// Outline status for one section of a build sheet order, and whether the runner may jump ahead.
import { hasAnswers, sectionData } from '@/lib/flows/answers';
import { blockingSectionErrors } from '@/lib/flows/branching';
import { validateSection } from '@/lib/flows/validateSection';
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

export function sectionStatus(
  section: Section,
  answers: FlowAnswers,
  showErrors: boolean,
  branching?: ReadonlySet<string>,
): SectionStatus {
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
