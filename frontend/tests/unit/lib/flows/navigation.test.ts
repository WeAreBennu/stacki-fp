// Tests for navOrder, nextPosition, previousPosition and resumePosition.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW, MAX_BUILDS } from '@/lib/flows/buildSheet';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { effectivePosition, navOrder, nextPosition, previousPosition, resumePosition } from '@/lib/flows/navigation';
import type { Build, FlowAnswers, PositionSection, Section } from '@/lib/flows/types';
import { answersWith, testModules } from './fixtures';

const modules = testModules();
const sectionsFor = (answers: FlowAnswers): Section[] => resolveFlow(BUILD_SHEET_FLOW, modules, answers);

const build = (id: string): Build => ({
  id, type: 'standard', name: id, dieArrival: 'tape', modules: {},
});
const builds = (count: number): Build[] =>
  Array.from({ length: count }, (_, i) => build(`b_${String(i).padStart(10, 'a')}`));

describe('navOrder', () => {
  it('inserts addBuild before ending when there are builds below the maximum', () => {
    const answers = answersWith({ builds: builds(1), services: { waferPrep: true } });
    const paths = navOrder(sectionsFor(answers), answers);
    expect(paths.at(-3)).toBe('addBuild');
    expect(paths.at(-2)).toBe('ending');
    expect(paths.at(-1)).toBe('review');
  });

  it('omits addBuild with no builds', () => {
    const answers = answersWith({ services: { waferPrep: true } });
    expect(navOrder(sectionsFor(answers), answers)).not.toContain('addBuild');
  });

  it('lists one entry per page, so a build appears once by its first section', () => {
    const answers = answersWith({ builds: builds(1) });
    const id = builds(1)[0].id;
    expect(navOrder(sectionsFor(answers), answers)).toEqual([
      'start', 'services', 'furnished', `build:${id}:dieInfo`, 'addBuild', 'ending', 'review',
    ]);
  });

  it('omits addBuild once the maximum is reached', () => {
    const answers = answersWith({ builds: builds(MAX_BUILDS), services: { waferPrep: true } });
    expect(navOrder(sectionsFor(answers), answers)).not.toContain('addBuild');
  });

  it('returns an empty list when there are no sections', () => {
    expect(navOrder([], answersWith({}))).toEqual([]);
  });
});

describe('nextPosition and previousPosition', () => {
  const order: PositionSection[] = ['start', 'services', 'ending'];

  it('moves to the next entry at step 0', () => {
    expect(nextPosition(order, 'start')).toEqual({ section: 'services', step: 0 });
  });

  it('returns null past the end', () => {
    expect(nextPosition(order, 'ending')).toBeNull();
  });

  it('moves to the previous entry at step 0', () => {
    expect(previousPosition(order, 'services')).toEqual({ section: 'start', step: 0 });
  });

  it('returns null before the start', () => {
    expect(previousPosition(order, 'start')).toBeNull();
  });
});

describe('resumePosition', () => {
  it('returns the saved position when its section is in navOrder', () => {
    const answers = answersWith({ services: { waferPrep: true } });
    const saved = { section: 'services' as const, step: 0 };
    expect(resumePosition(sectionsFor(answers), answers, saved)).toEqual(saved);
  });

  it('maps a saved inner section to the page that holds it, at step 0', () => {
    const answers = answersWith({ builds: [build('b_aaaaaaaaaa')] });
    const saved = { section: 'build:b_aaaaaaaaaa:marking' as const, step: 2 };
    expect(resumePosition(sectionsFor(answers), answers, saved)).toEqual({
      section: 'build:b_aaaaaaaaaa:dieInfo', step: 0,
    });
  });

  it('resumes on the page of the first section needing attention', () => {
    const answers = answersWith({
      start: { main: { note: 'x' } },
      furnished: { main: { note: 'x' } },
      builds: [{
        ...build('b_aaaaaaaaaa'),
        modules: { dieInfo: { main: { note: 'x' } }, package: { main: { note: 'x' } } },
      }],
    });
    expect(resumePosition(sectionsFor(answers), answers, null)).toEqual({
      section: 'build:b_aaaaaaaaaa:dieInfo', step: 0,
    });
  });

  it('keeps addBuild as a saved position while it is in the order', () => {
    const answers = answersWith({ builds: [build('b_aaaaaaaaaa')] });
    const saved = { section: 'addBuild' as const, step: 0 };
    expect(resumePosition(sectionsFor(answers), answers, saved)).toEqual(saved);
  });

  it('falls back to the first needs_attention section when the saved build was removed', () => {
    const answers = answersWith({ builds: [{ ...build('b_aaaaaaaaaa'), dieArrival: null }] });
    const saved = { section: 'build:b_zzzzzzzzzz:dieInfo' as const, step: 0 };
    // Empty required sections now count as needs_attention, so start (first in order) is the resume point.
    expect(resumePosition(sectionsFor(answers), answers, saved)).toEqual({ section: 'start', step: 0 });
  });

  it('falls back to start when there are no sections to resume into', () => {
    expect(resumePosition([], answersWith({}), null)).toEqual({ section: 'start', step: 0 });
  });

  it('falls back to start when there is no saved position and nothing needs attention', () => {
    const answers = answersWith({});
    expect(resumePosition(sectionsFor(answers), answers, null)).toEqual({ section: 'start', step: 0 });
  });
});

describe('effectivePosition', () => {
  const modules = testModules();
  const build: Build = { id: 'b1', type: 'overmold', name: 'Overmold 1', dieArrival: 'tape', modules: {} };

  it('returns a page position unchanged', () => {
    const answers = answersWith({ builds: [build] });
    const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answers);
    const position = { section: 'build:b1:dieInfo' as const, step: 0 };
    expect(effectivePosition(sections, answers, position)).toBe(position);
  });

  it('moves an inner section position to its page', () => {
    const answers = answersWith({ builds: [build] });
    const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answers);
    const position = { section: 'build:b1:marking' as const, step: 1 };
    expect(effectivePosition(sections, answers, position)).toEqual({ section: 'build:b1:dieInfo', step: 0 });
  });

  it('falls back to resumePosition for a position whose build was removed', () => {
    const answers = answersWith({});
    const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answers);
    const position = { section: 'build:b1:dieInfo' as const, step: 0 };
    expect(effectivePosition(sections, answers, position)).toEqual(resumePosition(sections, answers, null));
  });
});
