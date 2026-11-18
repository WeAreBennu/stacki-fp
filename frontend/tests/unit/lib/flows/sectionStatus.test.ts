// Tests for sectionStatus and canJump.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { canJump, sectionStatus } from '@/lib/flows/sectionStatus';
import type { Build, FlowAnswers, Section } from '@/lib/flows/types';
import { answersWith, testModules } from './fixtures';

const modules = testModules();
const sectionsFor = (answers: FlowAnswers): Section[] => resolveFlow(BUILD_SHEET_FLOW, modules, answers);
const find = (sections: Section[], path: string): Section => {
  const found = sections.find((s) => s.path === path);
  if (!found) throw new Error(`missing ${path}`);
  return found;
};

const build = (dieArrival: Build['dieArrival']): Build => ({
  id: 'b_aaaaaaaaaa', type: 'standard', name: 'S1', dieArrival, modules: {},
});

describe('sectionStatus', () => {
  it('is not_started when the section holds no answers', () => {
    const answers = answersWith({});
    expect(sectionStatus(find(sectionsFor(answers), 'start'), answers, false)).toBe('not_started');
  });

  it('is needs_attention for an empty section with a required field after a submit attempt', () => {
    const answers = answersWith({});
    expect(sectionStatus(find(sectionsFor(answers), 'start'), answers, true)).toBe('needs_attention');
  });

  it('is not_started for an empty section with a required field before a submit attempt', () => {
    const answers = answersWith({});
    expect(sectionStatus(find(sectionsFor(answers), 'start'), answers, false)).toBe('not_started');
  });

  it('is in_progress when answered but still invalid and no submit was attempted', () => {
    const answers = answersWith({ builds: [build(null)] });
    expect(sectionStatus(find(sectionsFor(answers), 'services'), answers, false)).toBe('in_progress');
  });

  it('is needs_attention when answered but invalid and submit was attempted', () => {
    const answers = answersWith({ builds: [build(null)] });
    expect(sectionStatus(find(sectionsFor(answers), 'services'), answers, true)).toBe('needs_attention');
  });

  it('is complete when the section validates', () => {
    const answers = answersWith({ start: { main: { note: 'x' } } });
    expect(sectionStatus(find(sectionsFor(answers), 'start'), answers, false)).toBe('complete');
  });

  it('counts services as answered by wafer prep or a build', () => {
    const none = answersWith({});
    expect(sectionStatus(find(sectionsFor(none), 'services'), none, false)).toBe('not_started');
    const prep = answersWith({ services: { waferPrep: true } });
    expect(sectionStatus(find(sectionsFor(prep), 'services'), prep, false)).toBe('complete');
    const withBuild = answersWith({ builds: [build('tape')] });
    expect(sectionStatus(find(sectionsFor(withBuild), 'services'), withBuild, false)).toBe('complete');
  });
});

describe('canJump', () => {
  it('opens the sections after services once services passes, as Next does', () => {
    const empty = answersWith({});
    expect(canJump(sectionsFor(empty), empty)).toBe(false);
    const onlyServices = answersWith({ services: { waferPrep: true } });
    expect(canJump(sectionsFor(onlyServices), onlyServices)).toBe(true);
    const both = answersWith({ services: { waferPrep: true }, start: { main: { note: 'x' } } });
    expect(canJump(sectionsFor(both), both)).toBe(true);
  });

  it('is false when there is no services section', () => {
    expect(canJump([], answersWith({}))).toBe(false);
  });
});
