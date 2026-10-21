// The build sheet flow, defined in code. Layouts follow the design spec, section 2.
import type { BuildType, DieArrival, FlowDefinition } from '@/lib/flows/types';

export const BUILD_TYPE_LABELS: Record<BuildType, string> = {
  standard: 'Standard assembly',
  overmold: 'Overmold',
  bgaFcCob: 'BGA / Flip chip / COB',
};

export const DIE_ARRIVAL_LABELS: Record<DieArrival, string> = {
  waffle_pack: 'Waffle pack',
  gel_pak: 'Gel-Pak',
  tape: 'Tape',
  wafer_prep: 'From wafer prep',
};

export const MAX_BUILDS = 10;

export const BUILD_SHEET_FLOW: FlowDefinition = {
  slug: 'build-sheet',
  version: 1,
  start: 'shared-start',
  furnished: 'furnished-materials',
  waferPrep: 'wafer-prep',
  ending: 'shared-ending',
  layouts: {
    standard: [
      { key: 'dieInfo', module: 'die-info' },
      { key: 'package', module: 'standard-package' },
      { key: 'wireBond', module: 'wire-bond' },
      { key: 'sealing', module: 'standard-sealing' },
      { key: 'marking', module: 'marking' },
    ],
    overmold: [
      { key: 'dieInfo', module: 'die-info' },
      { key: 'package', module: 'overmold-package' },
      { key: 'wireBond', module: 'wire-bond' },
      { key: 'marking', module: 'marking' },
    ],
    bgaFcCob: [
      { key: 'dieInfo', module: 'die-info' },
      { key: 'package', module: 'bga-package' },
      {
        key: 'wireBond',
        module: 'wire-bond',
        showIf: [
          { field: 'build.package.package.assembly_type', operator: 'contains', value: 'wire_bond' },
        ],
      },
      { key: 'flipChip', module: 'bga-flip-chip' },
      { key: 'smt', module: 'bga-smt' },
      { key: 'sealing', module: 'bga-sealing' },
      { key: 'marking', module: 'marking' },
    ],
  },
  guarded: [
    {
      module: 'bga-package',
      stepId: 'package',
      fieldId: 'assembly_type',
      label: 'Assembly type',
      type: 'checkbox',
      optionValues: ['wire_bond'],
    },
  ],
};

// Unique module slugs in order of first appearance across the flow.
export function moduleSlugsOf(def: FlowDefinition): string[] {
  const ordered = [
    def.start,
    def.furnished,
    def.waferPrep,
    ...Object.values(def.layouts).flatMap((entries) => entries.map((e) => e.module)),
    def.ending,
  ];
  return [...new Set(ordered)];
}
