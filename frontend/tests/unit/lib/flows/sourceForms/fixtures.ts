// A small module list and mapping for the source form helper tests.
import type { ModuleOutline, SourceFormMapping } from '@/lib/flows/sourceForms';

export const MODULES: ModuleOutline[] = [
  {
    slug: 'prep',
    name: 'Prep',
    steps: [
      { id: 'grind', title: 'Grind', fields: [{ id: 'final', label: 'Final' }, { id: 'initial', label: 'Initial' }] },
      { id: 'dice', title: 'Dice', fields: [{ id: 'street', label: 'Street' }] },
    ],
  },
  { slug: 'mark', name: 'Mark', steps: [{ id: 'mark', title: 'Mark', fields: [{ id: 'type', label: 'Type' }] }] },
];

export const MAPPING: SourceFormMapping = {
  prep: {
    grind: [{ forms: ['FM015'], evidence: 'sheet 4', inferred: false }],
    dice: [{ forms: ['FM015'], evidence: 'board', inferred: true }],
  },
  mark: {
    mark: [
      { forms: ['FM046'], evidence: 'sheet 6', inferred: false },
      { forms: ['FM183', 'FM013'], evidence: 'layouts', inferred: true },
    ],
  },
};
