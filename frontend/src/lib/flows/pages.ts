// Groups resolved sections into runner pages, matching the Figma layout of one
// page per service: every section of a build shares one page, and the fixed
// sections each keep their own. Pure: reads its arguments only.
import type { PositionSection, Section, SectionPath, SectionStatus } from '@/lib/flows/types';

export type PageGroup = 'start' | 'services' | 'finish';

export const PAGE_GROUP_LABELS: Record<PageGroup, string> = {
  start: 'Start',
  services: 'Services',
  finish: 'Finish',
};

// A page's key is the path of its first section, so saved positions and
// outline jumps keep using section paths.
export interface FlowPage {
  key: SectionPath;
  title: string;
  group: PageGroup;
  sections: Section[];
}

const GROUP_OF_FIXED: Record<string, PageGroup> = {
  start: 'start',
  services: 'start',
  furnished: 'start',
  waferPrep: 'services',
  ending: 'finish',
};

function pageFor(section: Section): FlowPage {
  return {
    key: section.path,
    title: section.build?.name ?? section.title,
    group: section.build ? 'services' : GROUP_OF_FIXED[section.path],
    sections: [section],
  };
}

const sameBuild = (page: FlowPage, section: Section): boolean =>
  section.build !== undefined && page.sections[0].build?.id === section.build.id;

export function groupPages(sections: readonly Section[]): FlowPage[] {
  const pages: FlowPage[] = [];
  for (const section of sections) {
    const last = pages[pages.length - 1];
    if (last && sameBuild(last, section)) last.sections.push(section);
    else pages.push(pageFor(section));
  }
  return pages;
}

export function pageContaining(
  pages: readonly FlowPage[],
  section: PositionSection,
): FlowPage | undefined {
  return pages.find((page) => page.sections.some((s) => s.path === section));
}

// One status for a page from its sections' statuses.
export function pageStatus(statuses: readonly SectionStatus[]): SectionStatus {
  if (statuses.includes('needs_attention')) return 'needs_attention';
  if (statuses.every((s) => s === 'complete')) return 'complete';
  if (statuses.every((s) => s === 'not_started')) return 'not_started';
  return 'in_progress';
}

// The key of the first page holding a section with submission errors.
export function firstPageWithErrors(
  pages: readonly FlowPage[],
  errorsBySection: Readonly<Record<string, unknown>>,
): SectionPath | undefined {
  return pages.find((page) => page.sections.some((s) => s.path in errorsBySection))?.key;
}
