// Tests for the field guard: module edits that would break fields the flow uses.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { checkFlowGuard, formatGuardViolations, scopedRefsOf } from '@/lib/flows/flowGuard';
import type { ModuleSeed } from '@/lib/flows/types';
import type { FormField, FormStep } from '@/lib/forms/types';

// The guard behaviour is tested against one fixed entry, so adding guarded
// fields to the real flow does not change these expectations.
const DEF = {
  ...BUILD_SHEET_FLOW,
  guarded: [{
    module: 'bga-package', stepId: 'package', fieldId: 'assembly_type',
    label: 'Assembly type', type: 'checkbox', optionValues: ['wire_bond'],
  }],
};

const assemblyField = (over: Partial<FormField> = {}): FormField => ({
  id: 'assembly_type',
  type: 'checkbox',
  label: 'Assembly type',
  options: [
    { value: 'wire_bond', label: 'Wire bond' },
    { value: 'flip_chip', label: 'Flip chip' },
  ],
  ...over,
} as FormField);

const bgaSteps = (field: FormField | null = assemblyField()): FormStep[] => [
  {
    id: 'package',
    title: 'Package',
    fields: field ? [field] : [],
  },
];

describe('checkFlowGuard', () => {
  it('reports no violations when the guarded field matches', () => {
    expect(checkFlowGuard(DEF, 'bga-package', bgaSteps())).toEqual([]);
  });

  it('reports missing when the guarded field is removed', () => {
    const v = checkFlowGuard(DEF, 'bga-package', bgaSteps(null));
    expect(v).toEqual([
      { stepId: 'package', fieldId: 'assembly_type', label: 'Assembly type', reason: 'missing' },
    ]);
  });

  it('reports missing when the guarded step is removed', () => {
    const v = checkFlowGuard(DEF, 'bga-package', []);
    expect(v).toHaveLength(1);
    expect(v[0].reason).toBe('missing');
  });

  it('reports type when the field type changes', () => {
    const v = checkFlowGuard(DEF, 'bga-package', bgaSteps(assemblyField({ type: 'select' })));
    expect(v).toEqual([
      { stepId: 'package', fieldId: 'assembly_type', label: 'Assembly type', reason: 'type' },
    ]);
  });

  it('reports option when a required option value is dropped', () => {
    const field = assemblyField({ options: [{ value: 'flip_chip', label: 'Flip chip' }] });
    const v = checkFlowGuard(DEF, 'bga-package', bgaSteps(field));
    expect(v).toEqual([
      {
        stepId: 'package',
        fieldId: 'assembly_type',
        label: 'Assembly type',
        reason: 'option',
        option: 'wire_bond',
      },
    ]);
  });

  it('returns no violations for other module slugs', () => {
    expect(checkFlowGuard(DEF, 'wire-bond', [])).toEqual([]);
    expect(checkFlowGuard(DEF, 'standard-package', [])).toEqual([]);
  });
});

describe('formatGuardViolations', () => {
  it('names each violated field for the editor', () => {
    expect(
      formatGuardViolations([
        { stepId: 'package', fieldId: 'assembly_type', label: 'Assembly type', reason: 'missing' },
      ]),
    ).toBe('Used by the build sheet flow: Assembly type (package.assembly_type)');
  });

  it('joins several violations with commas', () => {
    expect(
      formatGuardViolations([
        { stepId: 'a', fieldId: 'x', label: 'X', reason: 'missing' },
        { stepId: 'b', fieldId: 'y', label: 'Y', reason: 'type' },
      ]),
    ).toBe('Used by the build sheet flow: X (a.x), Y (b.y)');
  });
});

describe('scopedRefsOf', () => {
  it('finds the bga-assembly-type assembly_type reference from the wire bond layout', () => {
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, []).filter((r) => r.from === 'layout:bgaFcCob:wireBond');
    expect(refs).toEqual([
      {
        from: 'layout:bgaFcCob:wireBond',
        ref: 'build.assemblyType.assembly.assembly_type',
        targets: [{ module: 'bga-assembly-type', stepId: 'assembly', fieldId: 'assembly_type' }],
      },
    ]);
  });

  it('finds references nested in a group condition of a seed', () => {
    const seed: ModuleSeed = {
      slug: 'wire-bond',
      name: 'Wire bond',
      description: '',
      steps: [
        {
          id: 'main',
          title: 'Main',
          showIf: {
            logic: 'AND',
            rules: [
              {
                logic: 'OR',
                rules: [{ field: 'start.main.po', operator: 'eq', value: 'PO1' }],
              },
            ],
          },
          fields: [],
        },
      ],
    };
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, [seed]).filter((r) => r.from === 'wire-bond');
    expect(refs).toContainEqual({
      from: 'wire-bond',
      ref: 'start.main.po',
      targets: [{ module: 'shared-start', stepId: 'main', fieldId: 'po' }],
    });
  });

  it('finds references in option conditions of seeds', () => {
    const seed: ModuleSeed = {
      slug: 'wire-bond',
      name: 'Wire bond',
      description: '',
      steps: [{
        id: 'bonding',
        title: 'Bonding',
        fields: [{
          id: 'wire', type: 'select', label: 'Wire',
          options: [{ label: '1.0 mil', value: '1_0', showIf: [{ field: 'build.dieInfo.die.pad_opening', operator: 'gt', value: 50 }] }],
        }],
      }],
    };
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, [seed]).filter((r) => r.from === 'wire-bond');
    expect(refs.map((r) => r.ref)).toContain('build.dieInfo.die.pad_opening');
  });

  it('finds references in field showIf and children showIf of seeds', () => {
    const seed: ModuleSeed = {
      slug: 'wire-bond',
      name: 'Wire bond',
      description: '',
      steps: [
        {
          id: 'main',
          title: 'Main',
          fields: [
            {
              id: 'grp',
              type: 'group',
              label: 'Group',
              showIf: [{ field: 'furnished.a.b', operator: 'eq', value: 'x' }],
              children: [
                {
                  id: 'child',
                  type: 'text',
                  label: 'Child',
                  showIf: [{ field: 'waferPrep.c.d', operator: 'eq', value: 'y' }],
                },
              ],
            } as FormField,
          ],
        },
      ],
    };
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, [seed]).filter((r) => r.from === 'wire-bond');
    expect(refs.map((r) => r.ref)).toEqual(['furnished.a.b', 'waferPrep.c.d']);
    expect(refs[0].targets).toEqual([{ module: 'furnished-materials', stepId: 'a', fieldId: 'b' }]);
    expect(refs[1].targets).toEqual([{ module: 'wafer-prep', stepId: 'c', fieldId: 'd' }]);
  });

  it('skips build.meta references and references shorter than three parts', () => {
    const seed: ModuleSeed = {
      slug: 'wire-bond',
      name: 'Wire bond',
      description: '',
      steps: [
        {
          id: 'main',
          title: 'Main',
          showIf: [
            { field: 'build.meta.type', operator: 'eq', value: 'bgaFcCob' },
            { field: 'a.b', operator: 'eq', value: 'x' },
          ],
          fields: [],
        },
      ],
    };
    expect(scopedRefsOf(BUILD_SHEET_FLOW, [seed]).filter((r) => r.from === 'wire-bond')).toEqual([]);
  });

  it('gives an empty target list for an unknown three part reference', () => {
    const seed: ModuleSeed = {
      slug: 'wire-bond',
      name: 'Wire bond',
      description: '',
      steps: [
        {
          id: 'main',
          title: 'Main',
          showIf: [{ field: 'other.a.b', operator: 'eq', value: 'x' }],
          fields: [],
        },
      ],
    };
    expect(scopedRefsOf(BUILD_SHEET_FLOW, [seed]).filter((r) => r.from === 'wire-bond')).toEqual([
      { from: 'wire-bond', ref: 'other.a.b', targets: [] },
    ]);
  });

  const seedWith = (slug: string, ref: string): ModuleSeed => ({
    slug,
    name: slug,
    description: '',
    steps: [{ id: 'main', title: 'Main', showIf: [{ field: ref, operator: 'eq', value: 'x' }], fields: [] }],
  });

  it('gives no targets for a four part reference outside the build section', () => {
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, [seedWith('wire-bond', 'start.a.b.c')]);
    expect(refs.find((r) => r.from === 'wire-bond')?.targets).toEqual([]);
  });

  it('gives no targets for a build reference whose key is not in any layout', () => {
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, [seedWith('wire-bond', 'build.nope.s.f')]);
    expect(refs.find((r) => r.from === 'wire-bond')?.targets).toEqual([]);
  });

  it('gives no targets for a seed reference whose module appears in no layout', () => {
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, [seedWith('orphan', 'build.package.s.f')]);
    expect(refs.find((r) => r.from === 'orphan')?.targets).toEqual([]);
  });

  it('dedupes targets when the same key resolves in several layouts', () => {
    const refs = scopedRefsOf(BUILD_SHEET_FLOW, [seedWith('marking', 'build.marking.s.f')]);
    expect(refs.find((r) => r.from === 'marking')?.targets).toEqual([
      { module: 'marking', stepId: 's', fieldId: 'f' },
    ]);
  });

  it('limits a layout reference to its own layout type', () => {
    const def = {
      ...BUILD_SHEET_FLOW,
      layouts: {
        ...BUILD_SHEET_FLOW.layouts,
        standard: [
          ...BUILD_SHEET_FLOW.layouts.standard,
          { key: 'x', module: 'x', showIf: [{ field: 'build.package.s.f', operator: 'eq', value: 1 }] },
        ],
      },
    };
    const refs = scopedRefsOf(def as typeof BUILD_SHEET_FLOW, []);
    expect(refs.find((r) => r.from === 'layout:standard:x')?.targets).toEqual([
      { module: 'standard-package', stepId: 's', fieldId: 'f' },
    ]);
  });
});

describe('checkFlowGuard without option values', () => {
  it('ignores option checks when the guard lists none and the field has no options', () => {
    const def = {
      ...BUILD_SHEET_FLOW,
      guarded: [{ module: 'm', stepId: 's', fieldId: 'f', label: 'F', type: 'text' }],
    };
    const steps: FormStep[] = [{ id: 's', title: 'S', fields: [{ id: 'f', type: 'text', label: 'F' } as FormField] }];
    expect(checkFlowGuard(def, 'm', steps)).toEqual([]);
  });

  it('reports each listed option when the field has no options at all', () => {
    const steps: FormStep[] = [{ id: 'package', title: 'P', fields: [assemblyField({ options: undefined })] }];
    expect(checkFlowGuard(DEF, 'bga-package', steps)).toEqual([
      { stepId: 'package', fieldId: 'assembly_type', label: 'Assembly type', reason: 'option', option: 'wire_bond' },
    ]);
  });
});

describe('scopedRefsOf plain fields', () => {
  it('reads showIf on a field that has no children', () => {
    const seed: ModuleSeed = {
      slug: 'plain',
      name: 'Plain',
      description: '',
      steps: [
        {
          id: 'main',
          title: 'Main',
          fields: [{ id: 'f', type: 'text', label: 'F', showIf: [{ field: 'furnished.p.q', operator: 'eq', value: 1 }] } as FormField],
        },
      ],
    };
    expect(scopedRefsOf(BUILD_SHEET_FLOW, [seed]).filter((r) => r.from === 'plain')).toEqual([
      { from: 'plain', ref: 'furnished.p.q', targets: [{ module: 'furnished-materials', stepId: 'p', fieldId: 'q' }] },
    ]);
  });
});
