// Tests for validateFlowSubmission: the whole-order check shared by browser and server.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { emptyAnswers } from '@/lib/flows/answers';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import type { Build } from '@/lib/flows/types';
import { answersWith, testModules } from './fixtures';

const modules = testModules();
const note = { main: { note: 'x' } };

const standardBuild = (id = 'b_aaaaaaaaaa', name = 'Build A'): Build => ({
  id,
  type: 'standard',
  name,
  dieArrival: 'tape',
  modules: { dieInfo: note, package: note, wireBond: note, sealing: note, marking: note },
});

const completeOrder = () =>
  answersWith({
    start: note,
    furnished: note,
    ending: note,
    builds: [standardBuild()],
  });

const run = (raw: unknown) => validateFlowSubmission(BUILD_SHEET_FLOW, modules, raw);

describe('validateFlowSubmission', () => {
  it('accepts a complete one-standard-build order', () => {
    const result = run(completeOrder());
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.data?.builds[0]?.modules.dieInfo).toEqual(note);
  });

  it('drops wafer prep answers when services.waferPrep is false', () => {
    const result = run({ ...completeOrder(), waferPrep: note });
    expect(result.valid).toBe(true);
    expect(result.data?.waferPrep).toBeNull();
  });

  it('drops wire bond answers of a bgaFcCob build without wire bond, without error', () => {
    const bga: Build = {
      id: 'b_bbbbbbbbbb',
      type: 'bgaFcCob',
      name: 'Bga',
      dieArrival: 'gel_pak',
      modules: {
        assemblyType: { assembly: { assembly_type: ['flip_chip'] } },
        dieInfo: note,
        package: note,
        wireBond: note,
        flipChip: note,
        smt: note,
        sealing: note,
        marking: note,
      },
    };
    const result = run(answersWith({ start: note, furnished: note, ending: note, builds: [bga] }));
    expect(result.valid).toBe(true);
    expect(result.data?.builds[0]?.modules.wireBond).toBeUndefined();
    expect(result.data?.builds[0]?.modules.flipChip).toEqual(note);
  });

  it('keys non-branching section errors by section path without blocking submit', () => {
    const result = run(
      answersWith({
        start: note,
        furnished: note,
        ending: note,
        builds: [{ ...standardBuild(), modules: { ...standardBuild().modules, dieInfo: {} } }],
      }),
    );
    expect(result.valid).toBe(true);
    expect(result.blockingErrors).toEqual({});
    expect(Object.keys(result.errors)).toEqual(['build:b_aaaaaaaaaa:dieInfo']);
    expect(result.errors['build:b_aaaaaaaaaa:dieInfo']).toEqual({ 'main.note': expect.any(String) });
  });

  it('blocks submit when a visible branching question is unanswered', () => {
    const bga: Build = {
      id: 'b_bbbbbbbbbb',
      type: 'bgaFcCob',
      name: 'Bga',
      dieArrival: 'gel_pak',
      modules: { assemblyType: {}, dieInfo: note, package: note, marking: note },
    };
    const result = run(answersWith({ start: note, furnished: note, ending: note, builds: [bga] }));
    expect(result.valid).toBe(false);
    expect(result.blockingErrors).toEqual({
      'build:b_bbbbbbbbbb:assemblyType': { 'assembly.assembly_type': 'Assembly type is required' },
    });
    expect(result.errors['build:b_bbbbbbbbbb:assemblyType']).toEqual({
      'assembly.assembly_type': 'Assembly type is required',
    });
  });

  it('reports the order rule under services as a blocking error', () => {
    const result = run(emptyAnswers());
    expect(result.valid).toBe(false);
    expect(result.errors.services).toEqual({
      'services.order': 'Choose wafer prep or at least one assembly build',
    });
    expect(result.blockingErrors.services).toEqual({
      'services.order': 'Choose wafer prep or at least one assembly build',
    });
  });

  it('rejects a malformed envelope with envelope errors and no data', () => {
    const result = run({ ...completeOrder(), extra: {} });
    expect(result.valid).toBe(false);
    expect(result.data).toBeNull();
    expect(result.errors.envelope).toBeDefined();
    expect(result.blockingErrors.envelope).toBeDefined();
  });

  it('reports envelope issues by their joined path', () => {
    const bad = { ...completeOrder(), builds: [standardBuild('b_short')] };
    const result = run(bad);
    expect(result.data).toBeNull();
    expect(Object.keys(result.errors.envelope ?? {})).toContain('builds.0.id');
  });

  it('collects rule warnings and rule errors per section without blocking submit', () => {
    const withRules = testModules();
    const marking = withRules['marking'];
    withRules['marking'] = {
      ...marking,
      steps: [{
        ...marking.steps[0],
        rules: [
          { id: 'w', field: 'note', operator: 'neq', right: { value: 'x' }, severity: 'warning', message: 'Check note' },
          { id: 'e', field: 'note', operator: 'neq', right: { ref: 'build.dieInfo.main.note' }, severity: 'error', message: 'Differs' },
        ],
      }],
    };
    const result = validateFlowSubmission(BUILD_SHEET_FLOW, withRules, completeOrder());
    expect(result.warnings).toEqual([
      { ruleId: 'w', key: 'main.note', severity: 'warning', message: 'Check note', section: 'build:b_aaaaaaaaaa:marking' },
    ]);
    expect(result.valid).toBe(true);
    expect(result.blockingErrors).toEqual({});
    expect(result.errors['build:b_aaaaaaaaaa:marking']).toEqual({ 'main.note': 'Differs' });
  });
});
