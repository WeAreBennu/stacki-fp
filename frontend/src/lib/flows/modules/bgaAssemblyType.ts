// First section of a BGA / flip chip / COB build (#250, Chase at QP): the
// assembly type is the main branch point, so it is asked before die info and
// decides which of wire bond, flip chip and SMT the build shows.
import type { ModuleSeed } from '../types';
import { checks, opt, text } from './fields';

export const bgaAssemblyType: ModuleSeed = {
  slug: 'bga-assembly-type',
  name: 'Assembly type',
  description: 'Project name and assembly type for the build; the assembly type opens its own sections.',
  steps: [
    {
      id: 'assembly',
      title: 'Assembly type',
      fields: [
        text('project_name', 'Project name', {
          helpText: 'Each build has its own project name. One wafer can feed several devices, so names do not need to match.',
        }),
        checks('assembly_type', 'Assembly type', [
          opt('wire_bond', 'Wire bond'), opt('flip_chip', 'Flip chip'), opt('smt', 'SMT'),
        ], { helpText: 'Pick any. Each one adds its own section to this build.' }),
      ],
    },
  ],
};
