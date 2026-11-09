// Tests for grouping resolved sections into runner pages (one page per service).
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { firstPageWithErrors, groupPages, pageContaining, pageStatus } from '@/lib/flows/pages';
import type { Build, FlowAnswers } from '@/lib/flows/types';
import { answersWith, testModules } from './fixtures';

const modules = testModules();
const pagesFor = (answers: FlowAnswers) => groupPages(resolveFlow(BUILD_SHEET_FLOW, modules, answers));
const build = (id: string, name: string): Build => ({
  id, type: 'standard', name, dieArrival: 'tape', modules: {},
});

describe('groupPages', () => {
  it('gives each fixed section its own page and one page per build', () => {
    const answers = answersWith({
      services: { waferPrep: true },
      builds: [build('b1', 'Standard 1'), build('b2', 'Standard 2')],
    });
    expect(pagesFor(answers).map((p) => p.key)).toEqual([
      'start', 'services', 'furnished', 'waferPrep', 'build:b1:dieInfo', 'build:b2:dieInfo', 'ending',
    ]);
  });

  it('puts every section of a build on its page, in flow order', () => {
    const answers = answersWith({ builds: [build('b1', 'Standard 1')] });
    const page = pagesFor(answers).find((p) => p.key === 'build:b1:dieInfo');
    expect(page?.sections.map((s) => s.path)).toEqual([
      'build:b1:dieInfo', 'build:b1:package', 'build:b1:wireBond', 'build:b1:sealing', 'build:b1:marking',
    ]);
  });

  it('titles a build page with the build name and other pages with the section title', () => {
    const answers = answersWith({ builds: [build('b1', 'Rev A')] });
    const titles = Object.fromEntries(pagesFor(answers).map((p) => [p.key, p.title]));
    expect(titles['build:b1:dieInfo']).toBe('Rev A');
    expect(titles.services).toBe('Services and builds');
  });

  it('groups pages under Start, Services and Finish', () => {
    const answers = answersWith({ services: { waferPrep: true }, builds: [build('b1', 'Standard 1')] });
    const groups = Object.fromEntries(pagesFor(answers).map((p) => [p.key, p.group]));
    expect(groups).toEqual({
      start: 'start',
      services: 'start',
      furnished: 'start',
      waferPrep: 'services',
      'build:b1:dieInfo': 'services',
      ending: 'finish',
    });
  });
});

describe('pageContaining', () => {
  const answers = answersWith({ builds: [build('b1', 'Standard 1')] });
  const pages = pagesFor(answers);

  it('finds the page holding an inner section', () => {
    expect(pageContaining(pages, 'build:b1:marking')?.key).toBe('build:b1:dieInfo');
  });

  it('finds a page by its own key', () => {
    expect(pageContaining(pages, 'ending')?.key).toBe('ending');
  });

  it('returns undefined for addBuild and removed builds', () => {
    expect(pageContaining(pages, 'addBuild')).toBeUndefined();
    expect(pageContaining(pages, 'build:gone:dieInfo')).toBeUndefined();
  });
});

describe('pageStatus', () => {
  it('needs attention when any section does', () => {
    expect(pageStatus(['complete', 'needs_attention', 'not_started'])).toBe('needs_attention');
  });

  it('is complete only when every section is', () => {
    expect(pageStatus(['complete', 'complete'])).toBe('complete');
  });

  it('is not started only when no section is started', () => {
    expect(pageStatus(['not_started', 'not_started'])).toBe('not_started');
  });

  it('is in progress for a mix', () => {
    expect(pageStatus(['complete', 'not_started'])).toBe('in_progress');
    expect(pageStatus(['in_progress'])).toBe('in_progress');
  });
});

describe('firstPageWithErrors', () => {
  const answers = answersWith({ builds: [build('b1', 'Standard 1')] });
  const pages = pagesFor(answers);

  it('returns the page that holds the first failing section', () => {
    expect(firstPageWithErrors(pages, { 'build:b1:sealing': {} })).toBe('build:b1:dieInfo');
  });

  it('returns undefined when no section fails', () => {
    expect(firstPageWithErrors(pages, {})).toBeUndefined();
  });
});

// Every field on a page renders with its field id as the DOM id, so two steps
// on one page must not share a field id (labels would point at the wrong input).
describe('seeded pages', () => {
  const seeds = new Map(BUILD_SHEET_MODULES.map((m) => [m.slug, m]));
  const fieldIdsOf = (slugs: string[]): string[] =>
    slugs.flatMap((slug) => seeds.get(slug)?.steps.flatMap((step) => step.fields.map((f) => f.id)) ?? []);
  const repeats = (ids: string[]): string[] => ids.filter((id, i) => ids.indexOf(id) !== i);

  const def = BUILD_SHEET_FLOW;
  const pageModules: Record<string, string[]> = {
    start: [def.start],
    furnished: [def.furnished],
    waferPrep: [def.waferPrep],
    ending: [def.ending],
    ...Object.fromEntries(
      Object.entries(def.layouts).map(([type, entries]) => [type, entries.map((e) => e.module)]),
    ),
  };

  it.each(Object.entries(pageModules))('%s repeats no field id', (_page, slugs) => {
    expect(repeats(fieldIdsOf(slugs))).toEqual([]);
  });
});
