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

  it('flags an unanswered branching question even when validation.required is not set', () => {
    const bga: Build = { id: 'b_bbbbbbbbbb', type: 'bgaFcCob', name: 'BGA 1', dieArrival: 'tape', modules: {} };
    const answers = answersWith({ builds: [bga] });
    const pkg = find(sectionsFor(answers), 'build:b_bbbbbbbbbb:package');
    const branching = new Set(['bga-package:package.assembly_type']);
    expect(sectionStatus(pkg, answers, true, branching)).toBe('needs_attention');
  });

  it('flags a section with a live value constraint error even before submit', () => {
    const custom = testModules();
    custom['shared-start'] = {
      ...custom['shared-start'],
      steps: [
        {
          id: 'main',
          title: 'Main',
          fields: [
            { id: 'street_width', type: 'number', label: 'Street width', validation: { required: true, min: 45, minMessage: 'At least 45' } },
          ],
        },
        {
          id: 'hidden',
          title: 'Hidden',
          showIf: [{ field: 'main.street_width', operator: 'eq', value: 999 }],
          fields: [{ id: 'extra', type: 'number', label: 'Extra', validation: { min: 10 } }],
        },
      ],
    } as (typeof custom)[string];
    const answers = answersWith({ start: { main: { street_width: 20 } } });
    const start = resolveFlow(BUILD_SHEET_FLOW, custom, answers).find((s) => s.path === 'start') as Section;
    expect(sectionStatus(start, answers, false)).toBe('needs_attention');
    // Hidden second step is skipped when checking live entry errors.
    const validAnswers = answersWith({ start: { main: { street_width: 50 }, hidden: { extra: 1 } } });
    const validStart = resolveFlow(BUILD_SHEET_FLOW, custom, validAnswers).find((s) => s.path === 'start') as Section;
    expect(sectionStatus(validStart, validAnswers, false)).toBe('complete');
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
