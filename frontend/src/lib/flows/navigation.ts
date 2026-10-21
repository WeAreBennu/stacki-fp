// Next and Back order for the runner, and where a returning user resumes.
import { MAX_BUILDS } from '@/lib/flows/buildSheet';
import { sectionStatus } from '@/lib/flows/sectionStatus';
import type { FlowAnswers, FlowPosition, PositionSection, Section } from '@/lib/flows/types';

// Section paths in visiting order, with addBuild before ending while more builds may be added.
export function navOrder(sections: Section[], answers: FlowAnswers): PositionSection[] {
  const order: PositionSection[] = sections.map((s) => s.path);
  const count = answers.builds.length;
  const canAddBuild = count >= 1 && count < MAX_BUILDS;
  const endingIndex = order.indexOf('ending');
  if (canAddBuild && endingIndex >= 0) order.splice(endingIndex, 0, 'addBuild');
  return order;
}

export function nextPosition(order: PositionSection[], current: PositionSection): FlowPosition | null {
  const index = order.indexOf(current);
  if (index < 0 || index >= order.length - 1) return null;
  return { section: order[index + 1], step: 0 };
}

export function previousPosition(
  order: PositionSection[],
  current: PositionSection,
  lastStepOf: (path: PositionSection) => number,
): FlowPosition | null {
  const index = order.indexOf(current);
  if (index <= 0) return null;
  const previous = order[index - 1];
  return { section: previous, step: lastStepOf(previous) };
}

// Saved position when it is still reachable; otherwise the first section needing attention; otherwise start.
export function resumePosition(
  sections: Section[],
  answers: FlowAnswers,
  saved: FlowPosition | null,
): FlowPosition {
  if (saved && navOrder(sections, answers).includes(saved.section)) return saved;
  const attention = sections.find((s) => sectionStatus(s, answers, true) === 'needs_attention');
  if (attention) return { section: attention.path, step: 0 };
  return { section: 'start', step: 0 };
}

// The position to show: the saved one while it is still in the order, otherwise where a returning user resumes.
export function effectivePosition(
  sections: Section[],
  answers: FlowAnswers,
  position: FlowPosition,
): FlowPosition {
  if (navOrder(sections, answers).includes(position.section)) return position;
  return resumePosition(sections, answers, null);
}
