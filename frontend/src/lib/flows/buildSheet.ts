// The build sheet flow, defined in code. Layouts follow the design spec, section 2.
import type { BuildType, DieArrival, FlowDefinition, GuardedField, LayoutEntry } from '@/lib/flows/types';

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

// BGA layout conditions read the build's assembly type section (#250); the
// wire-bond module reads provider, decapsulation and package type from the
// package section (build.package.package.*).
function assemblyTypeIncludes(value: string): LayoutEntry['showIf'] {
  return [{ field: 'build.assemblyType.assembly.assembly_type', operator: 'contains', value }];
}

// Fields the package and sealing rules and the die info links read from other sections.
function unitGuard(module: string, stepId: string, fieldId: string, label: string): GuardedField {
  return { module, stepId, fieldId, label, type: 'unit' };
}

// Package fields the flow depends on all live in step "package".
function guard(module: string, fieldId: string, label: string, type: string, optionValues: string[]): GuardedField {
  return { module, stepId: 'package', fieldId, label, type, optionValues };
}

export const BUILD_SHEET_FLOW: FlowDefinition = {
  slug: 'build-sheet',
  version: 2,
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
      { key: 'assemblyType', module: 'bga-assembly-type' },
      { key: 'dieInfo', module: 'die-info' },
      { key: 'package', module: 'bga-package' },
      { key: 'wireBond', module: 'wire-bond', showIf: assemblyTypeIncludes('wire_bond') },
      { key: 'flipChip', module: 'bga-flip-chip', showIf: assemblyTypeIncludes('flip_chip') },
      { key: 'smt', module: 'bga-smt', showIf: assemblyTypeIncludes('smt') },
      // On the board the seal quantities follow the wire bond branch.
      { key: 'sealing', module: 'bga-sealing', showIf: assemblyTypeIncludes('wire_bond') },
      { key: 'marking', module: 'marking' },
    ],
  },
  guarded: [
    {
      module: 'bga-assembly-type', stepId: 'assembly', fieldId: 'assembly_type', label: 'Assembly type',
      type: 'checkbox', optionValues: ['wire_bond', 'flip_chip', 'smt'],
    },
    guard('bga-package', 'package_type', 'Package type', 'radio', ['bga', 'cob', 'other']),
    guard('bga-package', 'provider', 'Who provides the substrates?', 'radio', ['qp', 'customer']),
    guard('bga-package', 'decapsulation', 'Requires decapsulation?', 'radio', ['yes', 'no']),
    guard('standard-package', 'provider', 'Packages provided by', 'radio', ['qp', 'customer']),
    guard('standard-package', 'decapsulation', 'Requires plastic decapsulation?', 'radio', ['yes', 'no']),
    guard('overmold-package', 'provider', 'Packages provided by', 'radio', ['qp', 'customer']),
    // Wire bond and standard sealing read the package type (#250, #282).
    guard('standard-package', 'package_type', 'Package type', 'radio', ['ompp', 'other']),
    guard('overmold-package', 'package_type', 'Package type', 'radio', ['other']),
    unitGuard('die-info', 'die', 'die_length', 'Die length'),
    unitGuard('die-info', 'die', 'die_width', 'Die width'),
    unitGuard('die-info', 'die', 'die_thickness', 'Die thickness'),
    unitGuard('wafer-prep', 'backgrind', 'final_thickness', 'Final thickness'),
    {
      module: 'wafer-prep', stepId: 'backgrind', fieldId: 'backgrind', label: 'Backgrind needed?',
      type: 'radio', optionValues: ['yes', 'no'],
    },
    // Die info asks about traceability when wafer prep has no dicing.
    {
      module: 'wafer-prep', stepId: 'dicing', fieldId: 'dicing', label: 'Dicing needed?',
      type: 'radio', optionValues: ['yes', 'no'],
    },
    // Marking reads the lids of these rows (glassLids.ts).
    {
      module: 'standard-sealing', stepId: 'sealing', fieldId: 'configurations', label: 'Sealing configurations',
      type: 'group',
    },
    ...['standard-package', 'overmold-package', 'bga-package'].map((module) => ({
      module, stepId: 'package', fieldId: 'package_quantity', label: 'Quantity', type: 'number',
    })),
    { module: 'wafer-prep', stepId: 'dicing', fieldId: 'die_size_x', label: 'Final die size X', type: 'number' },
    { module: 'wafer-prep', stepId: 'dicing', fieldId: 'die_size_y', label: 'Final die size Y', type: 'number' },
    {
      module: 'shared-start', stepId: 'delivery', fieldId: 'delivery_speed', label: 'Delivery speed',
      type: 'radio', optionValues: ['standard', 'expedite', 'premium'],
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
