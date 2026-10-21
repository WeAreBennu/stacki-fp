// Outline status for one section of a build sheet order, and whether the runner may jump ahead.
import { hasAnswers, sectionData } from '@/lib/flows/answers';
import { validateSection } from '@/lib/flows/validateSection';
import type { FlowAnswers, Section, SectionStatus } from '@/lib/flows/types';

function isAnswered(section: Section, answers: FlowAnswers): boolean {
  if (section.path === 'services') {
    return answers.services.waferPrep || answers.builds.length > 0;
  }
  return hasAnswers(sectionData(answers, section.path));
}

function hasErrors(section: Section, answers: FlowAnswers): boolean {
  return Object.keys(validateSection(section, answers).errors).length > 0;
}

export function sectionStatus(
  section: Section,
  answers: FlowAnswers,
  submitAttempted: boolean,
): SectionStatus {
  const invalid = hasErrors(section, answers);
  if (submitAttempted && invalid) return 'needs_attention';
  if (!isAnswered(section, answers)) return 'not_started';
  if (!invalid) return 'complete';
  return 'in_progress';
}

// Jumping ahead needs the start and services sections to be valid first.
export function canJump(sections: Section[], answers: FlowAnswers): boolean {
  return ['start', 'services'].every((path) => {
    const section = sections.find((s) => s.path === path);
    return section !== undefined && !hasErrors(section, answers);
  });
}
