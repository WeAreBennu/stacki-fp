// Turns the flow definition, loaded module schemas and answers into the ordered
// list of visible sections. Pure: no I/O, no mutation of its inputs.
import { buildDisplayName } from '@/lib/flows/builds';
import { buildScope } from '@/lib/flows/scope';
import { MissingModuleError } from '@/lib/flows/flowErrors';
import { evaluateConditions } from '@/lib/forms/conditionalLogic';
import type {
  Build,
  FlowAnswers,
  FlowDefinition,
  ModuleSchema,
  ModuleSchemas,
  Section,
} from '@/lib/flows/types';

function schemaOf(modules: ModuleSchemas, slug: string): ModuleSchema {
  const schema = modules[slug];
  if (!schema) throw new MissingModuleError(slug);
  return schema;
}

function fixedSection(
  modules: ModuleSchemas,
  path: 'start' | 'furnished' | 'waferPrep' | 'ending',
  slug: string,
  answers: FlowAnswers,
): Section {
  const schema = schemaOf(modules, slug);
  return {
    path,
    title: schema.name,
    module: slug,
    steps: schema.steps,
    scope: buildScope(answers),
  };
}

function buildSections(
  def: FlowDefinition,
  modules: ModuleSchemas,
  answers: FlowAnswers,
  build: Build,
): Section[] {
  const scope = buildScope(answers, build);
  return def.layouts[build.type].flatMap((entry) => {
    const visible = evaluateConditions(entry.showIf, { formData: {}, currentStep: 0, scope });
    if (!visible) return [];
    const schema = schemaOf(modules, entry.module);
    // A module with every step switched off (#123) is a service turned off.
    if (schema.steps.length === 0) return [];
    return [
      {
        path: `build:${build.id}:${entry.key}`,
        title: schema.name,
        module: entry.module,
        build: { id: build.id, name: buildDisplayName(answers.builds, build) },
        steps: schema.steps,
        scope,
      },
    ];
  });
}

export function resolveFlow(
  def: FlowDefinition,
  modules: ModuleSchemas,
  answers: FlowAnswers,
): Section[] {
  const services: Section = {
    path: 'services',
    title: 'Services and builds',
    module: null,
    steps: [],
    scope: buildScope(answers),
  };
  const head = [
    fixedSection(modules, 'start', def.start, answers),
    services,
    fixedSection(modules, 'furnished', def.furnished, answers),
  ];
  const waferPrep = answers.services.waferPrep
    ? [fixedSection(modules, 'waferPrep', def.waferPrep, answers)]
    : [];
  const builds = answers.builds.flatMap((build) =>
    buildSections(def, modules, answers, build),
  );
  return [
    ...head,
    ...waferPrep,
    ...builds,
    fixedSection(modules, 'ending', def.ending, answers),
  ];
}
