// Next and Back order for the runner, and where a returning user resumes.
// The runner moves a page at a time (see pages.ts), so every position it
// produces is a page key at step 0.
import { MAX_BUILDS } from '@/lib/flows/buildSheet';
import { groupPages, pageContaining } from '@/lib/flows/pages';
import { sectionStatus } from '@/lib/flows/sectionStatus';
import type { FlowAnswers, FlowPosition, PositionSection, Section } from '@/lib/flows/types';

// The first page of the flow, where a new or duplicated draft opens.
export const START: FlowPosition = { section: 'start', step: 0 };

// Page keys in visiting order, with addBuild before ending while more builds
// may be added, and the review step at the end.
export function navOrder(sections: Section[], answers: FlowAnswers): PositionSection[] {
  const order: PositionSection[] = groupPages(sections).map((page) => page.key);
  const count = answers.builds.length;
  const canAddBuild = count >= 1 && count < MAX_BUILDS;
  const endingIndex = order.indexOf('ending');
  if (canAddBuild && endingIndex >= 0) order.splice(endingIndex, 0, 'addBuild');
  if (order.length > 0) order.push('review');
  return order;
}

export function nextPosition(order: PositionSection[], current: PositionSection): FlowPosition | null {
  const index = order.indexOf(current);
  if (index < 0 || index >= order.length - 1) return null;
  return { section: order[index + 1], step: 0 };
}

export function previousPosition(order: PositionSection[], current: PositionSection): FlowPosition | null {
  const index = order.indexOf(current);
  if (index <= 0) return null;
  return { section: order[index - 1], step: 0 };
}

// The page position for a saved section (pages hold several sections), or null when it is gone.
function pagePositionOf(sections: Section[], answers: FlowAnswers, section: PositionSection): FlowPosition | null {
  if (navOrder(sections, answers).includes(section)) return { section, step: 0 };
  const page = pageContaining(groupPages(sections), section);
  return page ? { section: page.key, step: 0 } : null;
}

// Saved position when it is still reachable; otherwise the first page needing attention; otherwise start.
export function resumePosition(
  sections: Section[],
  answers: FlowAnswers,
  saved: FlowPosition | null,
): FlowPosition {
  const savedPage = saved ? pagePositionOf(sections, answers, saved.section) : null;
  if (savedPage) return savedPage;
  const attention = sections.find((s) => sectionStatus(s, answers, true) === 'needs_attention');
  return (attention && pagePositionOf(sections, answers, attention.path)) || START;
}

// The position to show: the current page while it is still in the order, otherwise where a returning user resumes.
export function effectivePosition(
  sections: Section[],
  answers: FlowAnswers,
  position: FlowPosition,
): FlowPosition {
  if (navOrder(sections, answers).includes(position.section)) return position;
  return resumePosition(sections, answers, position);
}
