// Tests for resolveFlow: the ordered list of visible sections for an order.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { emptyAnswers } from '@/lib/flows/answers';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { MissingModuleError } from '@/lib/flows/flowErrors';
import type { Build, BuildType, FlowAnswers } from '@/lib/flows/types';
import { answersWith, testModules } from './fixtures';

const modules = testModules();

const buildOf = (id: string, type: BuildType, name: string, extra: Partial<Build> = {}): Build => ({
  id,
  type,
  name,
  dieArrival: null,
  modules: {},
  ...extra,
});

const pathsOf = (answers: FlowAnswers) =>
  resolveFlow(BUILD_SHEET_FLOW, modules, answers).map((s) => s.path);

describe('resolveFlow fixed sections', () => {
  it('lists start, services, furnished and ending when wafer prep is off', () => {
    expect(pathsOf(emptyAnswers())).toEqual(['start', 'services', 'furnished', 'ending']);
  });

  it('adds waferPrep after furnished when wafer prep is on', () => {
    const answers = answersWith({ services: { waferPrep: true } });
    expect(pathsOf(answers)).toEqual(['start', 'services', 'furnished', 'waferPrep', 'ending']);
  });

  it('gives the services section no module and no steps', () => {
    const services = resolveFlow(BUILD_SHEET_FLOW, modules, emptyAnswers())[1];
    expect(services).toMatchObject({
      path: 'services',
      title: 'Services and builds',
      module: null,
      steps: [],
    });
  });

  it('uses the module name and steps for fixed sections', () => {
    const start = resolveFlow(BUILD_SHEET_FLOW, modules, emptyAnswers())[0];
    expect(start).toMatchObject({
      path: 'start',
      title: 'Shared Start',
      module: 'shared-start',
      steps: modules['shared-start'].steps,
    });
  });

  it('gives every section the scope built from the answers', () => {
    const answers = answersWith({ start: { s: { a: 1 } } });
    for (const section of resolveFlow(BUILD_SHEET_FLOW, modules, answers)) {
      expect(section.scope.start).toEqual({ s: { a: 1 } });
      expect(section.scope.build).toBeUndefined();
    }
  });
});

describe('resolveFlow build sections', () => {
  it('yields the standard build keys in order with their modules', () => {
    const answers = answersWith({ builds: [buildOf('b1', 'standard', 'Std 1')] });
    const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answers).filter((s) =>
      s.path.startsWith('build:'),
    );
    expect(sections.map((s) => s.path)).toEqual([
      'build:b1:dieInfo',
      'build:b1:package',
      'build:b1:wireBond',
      'build:b1:sealing',
      'build:b1:marking',
    ]);
    expect(sections.map((s) => s.module)).toEqual([
      'die-info',
      'standard-package',
      'wire-bond',
      'standard-sealing',
      'marking',
    ]);
  });

  it('yields four sections for an overmold build', () => {
    const answers = answersWith({ builds: [buildOf('b1', 'overmold', 'Om 1')] });
    const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answers).filter((s) =>
      s.path.startsWith('build:'),
    );
    expect(sections).toHaveLength(4);
  });

  it('omits wireBond for a bgaFcCob build unless assembly_type contains wire_bond', () => {
    const flipOnly = buildOf('b1', 'bgaFcCob', 'Bga 1', {
      modules: { package: { package: { assembly_type: ['flip_chip'] } } },
    });
    const withWire = buildOf('b2', 'bgaFcCob', 'Bga 2', {
      modules: { package: { package: { assembly_type: ['wire_bond'] } } },
    });
    const keys = (b: Build) =>
      resolveFlow(BUILD_SHEET_FLOW, modules, answersWith({ builds: [b] }))
        .filter((s) => s.path.startsWith('build:'))
        .map((s) => s.path.split(':')[2]);
    expect(keys(flipOnly)).toEqual(['dieInfo', 'package', 'flipChip', 'smt', 'sealing', 'marking']);
    expect(keys(withWire)).toEqual([
      'dieInfo',
      'package',
      'wireBond',
      'flipChip',
      'smt',
      'sealing',
      'marking',
    ]);
  });

  it('keeps the array order of two builds', () => {
    const answers = answersWith({
      builds: [buildOf('b2', 'overmold', 'Second'), buildOf('b1', 'standard', 'First')],
    });
    const builds = resolveFlow(BUILD_SHEET_FLOW, modules, answers)
      .filter((s) => s.path.startsWith('build:'))
      .map((s) => s.build?.id);
    expect(builds.slice(0, 4)).toEqual(['b2', 'b2', 'b2', 'b2']);
    expect(builds.slice(4)[0]).toBe('b1');
  });

  it('sets the build reference, module title and build scope on build sections', () => {
    const answers = answersWith({
      builds: [buildOf('b1', 'overmold', 'Om 1', { dieArrival: 'wafer_prep' })],
    });
    const section = resolveFlow(BUILD_SHEET_FLOW, modules, answers).find(
      (s) => s.path === 'build:b1:dieInfo',
    );
    expect(section).toMatchObject({
      title: 'Die Info',
      module: 'die-info',
      build: { id: 'b1', name: 'Om 1' },
    });
    expect(section?.scope.build?.meta).toEqual({
      type: 'overmold',
      name: 'Om 1',
      dieArrival: 'wafer_prep',
      dieFrom: 'wafer_prep',
    });
  });

  it('throws MissingModuleError when a visible module is not loaded', () => {
    const { marking: _omit, ...partial } = modules;
    const answers = answersWith({ builds: [buildOf('b1', 'standard', 'Std 1')] });
    let caught: unknown;
    try {
      resolveFlow(BUILD_SHEET_FLOW, partial, answers);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(MissingModuleError);
    expect((caught as MissingModuleError).slug).toBe('marking');
    expect((caught as MissingModuleError).message).toBe('Module not loaded: marking');
  });
});
