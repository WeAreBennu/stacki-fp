// Tests for branching question detection and blocking error checks.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import {
  blockingPageErrors,
  blockingSectionErrors,
  branchingFieldsOf,
  isFieldUnanswered,
} from '@/lib/flows/branching';
import { groupPages } from '@/lib/flows/pages';
import { pageSteps } from '@/lib/flows/pageSteps';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type { Build, FlowAnswers, ModuleSchemas, Section } from '@/lib/flows/types';
import { answersWith, testModules } from './fixtures';

const seededModules = (): ModuleSchemas =>
  Object.fromEntries(BUILD_SHEET_MODULES.map((m) => [m.slug, { ...m, revision: 1 }]));

describe('isFieldUnanswered', () => {
  it('treats undefined, null, empty string, empty array, and blank unit as unanswered', () => {
    expect(isFieldUnanswered(undefined)).toBe(true);
    expect(isFieldUnanswered(null)).toBe(true);
    expect(isFieldUnanswered('')).toBe(true);
    expect(isFieldUnanswered([])).toBe(true);
    expect(isFieldUnanswered({ value: '', unit: 'um' })).toBe(true);
  });

  it('treats non-empty values including 0 as answered', () => {
    expect(isFieldUnanswered('yes')).toBe(false);
    expect(isFieldUnanswered(0)).toBe(false);
    expect(isFieldUnanswered(['wire_bond'])).toBe(false);
    expect(isFieldUnanswered({ value: 50, unit: 'um' })).toBe(false);
  });
});

describe('branchingFieldsOf', () => {
  it('collects layout, step, field, option, child, and linkedTo.when showIf targets', () => {
    const modules = testModules();
    modules['shared-start'] = {
      slug: 'shared-start',
      name: 'Shared Start',
      revision: 1,
      steps: [
        {
          id: 'main',
          title: 'Main',
          fields: [
            { id: 'trigger_field', type: 'radio', label: 'Trigger field', options: [{ label: 'Yes', value: 'yes' }] },
            { id: 'trigger_opt', type: 'radio', label: 'Trigger opt', options: [{ label: 'A', value: 'a' }] },
            { id: 'trigger_child', type: 'radio', label: 'Trigger child', options: [{ label: 'X', value: 'x' }] },
            { id: 'trigger_step', type: 'radio', label: 'Trigger step', options: [{ label: 'Go', value: 'go' }] },
            { id: 'trigger_link', type: 'radio', label: 'Trigger link', options: [{ label: 'On', value: 'on' }] },
            { id: 'plain', type: 'text', label: 'Plain', validation: { required: true } },
            {
              id: 'dependent',
              type: 'select',
              label: 'Dependent',
              showIf: [{ field: 'main.trigger_field', operator: 'eq', value: 'yes' }],
              options: [
                { label: 'One', value: '1', showIf: [{ field: 'main.trigger_opt', operator: 'eq', value: 'a' }] },
              ],
            },
            {
              id: 'rows',
              type: 'group',
              label: 'Rows',
              children: [
                { id: 'col', type: 'text', label: 'Col', showIf: [{ field: 'main.trigger_child', operator: 'eq', value: 'x' }] },
              ],
            },
            {
              id: 'linked',
              type: 'text',
              label: 'Linked',
              linkedTo: {
                ref: 'start.main.plain',
                source: 'Start',
                when: [{ field: 'main.trigger_link', operator: 'eq', value: 'on' }],
              },
            },
          ],
        },
        {
          id: 'second',
          title: 'Second',
          showIf: [{ field: 'main.trigger_step', operator: 'eq', value: 'go' }],
          fields: [{ id: 'extra', type: 'text', label: 'Extra' }],
        },
      ],
    };
    modules['furnished-materials'] = {
      slug: 'furnished-materials',
      name: 'Furnished Materials',
      revision: 1,
      steps: [
        {
          id: 'm',
          title: 'M',
          fields: [
            { id: 'cross_fixed', type: 'text', label: 'Cross', showIf: [{ field: 'start.main.plain', operator: 'eq', value: 'hi' }] },
            { id: 'cross_builds', type: 'text', label: 'Builds', showIf: [{ field: 'builds.package.package.assembly_type', operator: 'contains', value: 'wire_bond' }] },
          ],
        },
      ],
    };
    modules['wafer-prep'] = {
      slug: 'wafer-prep',
      name: 'Wafer Prep',
      revision: 1,
      steps: [
        {
          id: 'w',
          title: 'W',
          fields: [
            { id: 'cross_f', type: 'text', label: 'CF', showIf: [{ field: 'furnished.m.cross_fixed', operator: 'eq', value: '1' }] },
            { id: 'cross_wp', type: 'text', label: 'CWP', showIf: [{ field: 'waferPrep.w.cross_f', operator: 'eq', value: '1' }] },
          ],
        },
      ],
    };
    modules['wire-bond'] = {
      slug: 'wire-bond',
      name: 'Wire Bond',
      revision: 1,
      steps: [
        {
          id: 'wb',
          title: 'WB',
          fields: [
            { id: 'dep', type: 'text', label: 'Dep', showIf: [{ field: 'build.package.main.note', operator: 'eq', value: 'x' }] },
            { id: 'seal_dep', type: 'text', label: 'SealDep', showIf: [{ field: 'build.sealing.main.note', operator: 'eq', value: 'x' }] },
            { id: 'meta_dep', type: 'text', label: 'Meta', showIf: [{ field: 'build.meta.dieFrom', operator: 'eq', value: 'client' }] },
            { id: 'bad_ref', type: 'text', label: 'Bad', showIf: [{ field: 'unknown.a.b', operator: 'eq', value: '1' }] },
            { id: 'bad_single', type: 'text', label: 'Single', showIf: [{ field: 'singlepart', operator: 'eq', value: '1' }] },
          ],
        },
      ],
    };
    modules['standard-sealing'] = {
      slug: 'standard-sealing',
      name: 'Standard Sealing',
      revision: 1,
      steps: [
        {
          id: 'seal',
          title: 'Seal',
          fields: [
            { id: 'from_pkg', type: 'text', label: 'FromPkg', showIf: [{ field: 'build.package.main.note', operator: 'eq', value: 'y' }] },
          ],
        },
      ],
    };

    const branching = branchingFieldsOf(BUILD_SHEET_FLOW, modules);
    expect(branching.has('bga-assembly-type:assembly.assembly_type')).toBe(true);
    expect(branching.has('shared-start:main.trigger_field')).toBe(true);
    expect(branching.has('shared-start:main.trigger_opt')).toBe(true);
    expect(branching.has('shared-start:main.trigger_child')).toBe(true);
    expect(branching.has('shared-start:main.trigger_step')).toBe(true);
    expect(branching.has('shared-start:main.trigger_link')).toBe(true);
    expect(branching.has('shared-start:main.plain')).toBe(true);
    expect(branching.has('furnished-materials:m.cross_fixed')).toBe(true);
    expect(branching.has('wafer-prep:w.cross_f')).toBe(true);
    expect(branching.has('standard-package:main.note')).toBe(true);
    expect(branching.has('overmold-package:main.note')).toBe(true);
    expect(branching.has('shared-start:second.extra')).toBe(false);
  });

  it('identifies real build sheet branching questions and excludes leaf fields', () => {
    const branching = branchingFieldsOf(BUILD_SHEET_FLOW, seededModules());
    expect(branching.has('furnished-materials:materials.sending_materials')).toBe(true);
    expect(branching.has('bga-assembly-type:assembly.assembly_type')).toBe(true);
    expect(branching.has('bga-package:package.package_type')).toBe(true);
    expect(branching.has('bga-package:package.bga_balling')).toBe(true);
    expect(branching.has('wafer-prep:backgrind.backgrind')).toBe(true);
    expect(branching.has('wafer-prep:backgrind.backside_material')).toBe(true);
    expect(branching.has('bga-assembly-type:assembly.project_name')).toBe(false);
    expect(branching.has('shared-start:header.company')).toBe(false);
  });
});

describe('blockingSectionErrors and blockingPageErrors', () => {
  const modules = seededModules();
  const branching = branchingFieldsOf(BUILD_SHEET_FLOW, modules);

  const findSection = (answers: FlowAnswers, path: string): Section => {
    const found = resolveFlow(BUILD_SHEET_FLOW, modules, answers).find((s) => s.path === path);
    if (!found) throw new Error(`missing ${path}`);
    return found;
  };

  it('returns services errors for the services section', () => {
    const answers = answersWith({});
    const errors = blockingSectionErrors(findSection(answers, 'services'), answers, branching);
    expect(errors['services.order']).toBeDefined();
  });

  it('blocks on visible unanswered branching questions and ignores non-branching fields', () => {
    const answers = answersWith({ services: { waferPrep: true } });
    const furnished = findSection(answers, 'furnished');
    expect(blockingSectionErrors(furnished, answers, branching)).toEqual({
      'materials.sending_materials': expect.any(String),
    });

    const start = findSection(answers, 'start');
    const startBlocking = blockingSectionErrors(start, answers, branching);
    expect(Object.keys(startBlocking).sort()).toEqual([
      'contacts.add_secondary',
      'order.dpas',
      'order.payment_method',
    ]);
    expect(startBlocking['header.company']).toBeUndefined();
  });

  it('does not block on a hidden nested branching question until its parent branch opens', () => {
    const noBg = answersWith({
      services: { waferPrep: true },
      waferPrep: {
        wafer: { quantity_type: 'whole' }, ids: { ids_known: 'no' },
        features: { bumped: 'no', multi_project: 'no' },
        backgrind: { backgrind: 'no' },
        dicing: { dicing: 'no' },
      },
    });
    expect(blockingSectionErrors(findSection(noBg, 'waferPrep'), noBg, branching)).toEqual({});

    const yesBg = answersWith({
      services: { waferPrep: true },
      waferPrep: {
        wafer: { quantity_type: 'whole' }, ids: { ids_known: 'no' },
        features: { bumped: 'no', multi_project: 'no' },
        backgrind: { backgrind: 'yes' },
        dicing: { dicing: 'no' },
      },
    });
    expect(blockingSectionErrors(findSection(yesBg, 'waferPrep'), yesBg, branching)).toEqual({
      'backgrind.backside_material': expect.any(String),
    });
  });

  it('checks blockingPageErrors across all sections of a build page', () => {
    const bga: Build = {
      id: 'b_bbbbbbbbbb',
      type: 'bgaFcCob',
      name: 'BGA 1',
      dieArrival: 'waffle_pack',
      modules: {},
    };
    const answers = answersWith({ builds: [bga] });
    const pages = groupPages(resolveFlow(BUILD_SHEET_FLOW, modules, answers));
    const buildPage = pages.find((p) => p.key === 'build:b_bbbbbbbbbb:assemblyType')!;
    const steps = pageSteps(buildPage, answers, 'f1');
    const blocking = blockingPageErrors(steps, branching);

    expect(blocking['build:b_bbbbbbbbbb:assemblyType/assembly']).toEqual({
      assembly_type: expect.any(String),
    });
    expect(blocking['build:b_bbbbbbbbbb:package/package']).toMatchObject({
      package_type: expect.any(String),
    });
    // Non-branching required fields are not in blocking errors.
    expect(blocking['build:b_bbbbbbbbbb:assemblyType/assembly']?.project_name).toBeUndefined();
    expect(blocking['build:b_bbbbbbbbbb:package/package']?.pitch).toBeUndefined();
  });

  it('returns empty blockingPageErrors when a section has no module or no unanswered branching fields', () => {
    const answers = answersWith({ services: { waferPrep: true }, furnished: { materials: { sending_materials: 'no' } } });
    const pages = groupPages(resolveFlow(BUILD_SHEET_FLOW, modules, answers));
    const furnishedPage = pages.find((p) => p.key === 'furnished')!;
    expect(blockingPageErrors(pageSteps(furnishedPage, answers, 'f1'), branching)).toEqual({});
  });

  it('uses custom requiredMessage when configured on a branching field and skips hidden steps', () => {
    const customModules = testModules();
    customModules['shared-start'] = {
      slug: 'shared-start',
      name: 'Shared Start',
      revision: 1,
      steps: [
        {
          id: 'main',
          title: 'Main',
          fields: [
            {
              id: 'gate',
              type: 'radio',
              label: 'Gate',
              options: [{ label: 'Yes', value: 'yes' }],
              validation: { required: true, requiredMessage: 'Pick a gate option' },
            },
          ],
        },
        {
          id: 'hidden_step',
          title: 'Hidden',
          showIf: [{ field: 'main.gate', operator: 'eq', value: 'yes' }],
          fields: [
            { id: 'inner_gate', type: 'radio', label: 'Inner', options: [{ label: 'A', value: 'a' }] },
            { id: 'leaf', type: 'text', label: 'Leaf', showIf: [{ field: 'hidden_step.inner_gate', operator: 'eq', value: 'a' }] },
          ],
        },
      ],
    };
    const customBranching = branchingFieldsOf(BUILD_SHEET_FLOW, customModules);
    const answers = answersWith({});
    const start = resolveFlow(BUILD_SHEET_FLOW, customModules, answers).find((s) => s.path === 'start')!;
    expect(blockingSectionErrors(start, answers, customBranching)).toEqual({
      'main.gate': 'Pick a gate option',
    });
  });
});
