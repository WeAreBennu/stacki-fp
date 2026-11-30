// Shared fixtures for flow tests: a loaded module schema per slug, and answer helpers.
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import { emptyAnswers } from '@/lib/flows/answers';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';

const titleCase = (slug: string): string =>
  slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

// One loaded schema per module slug in the build sheet flow.
// bga-assembly-type carries an assembly_type checkbox so branch conditions can be tested.
export function testModules(): ModuleSchemas {
  const modules: ModuleSchemas = {};
  for (const slug of moduleSlugsOf(BUILD_SHEET_FLOW)) {
    const steps =
      slug === 'bga-assembly-type'
        ? [
            {
              id: 'assembly',
              title: 'Main',
              fields: [
                {
                  id: 'assembly_type',
                  type: 'checkbox',
                  label: 'Assembly type',
                  options: [
                    { label: 'Wire bond', value: 'wire_bond' },
                    { label: 'Flip chip', value: 'flip_chip' },
                  ],
                },
              ],
            },
          ]
        : [
            {
              id: 'main',
              title: 'Main',
              fields: [
                { id: 'note', type: 'text', label: 'Note', validation: { required: true } },
              ],
            },
          ];
    modules[slug] = { slug, name: titleCase(slug), revision: 1, steps } as ModuleSchemas[string];
  }
  return modules;
}

export function answersWith(partial: Partial<FlowAnswers>): FlowAnswers {
  return { ...emptyAnswers(), ...partial };
}
