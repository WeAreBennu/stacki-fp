// An order's answers reduced to what a client may see in the given modules
// (pass the client modules: switched off and internal parts already left
// out). Each fixed section is trimmed against its module, each build module
// against the module its layout key names; layout keys the build type does
// not have are dropped. Pure: no I/O, inputs are not changed.
import { keepKnownAnswers } from '@/lib/flows/duplicate/keepKnownAnswers';
import type { Build, FlowAnswers, FlowDefinition, ModuleSchemas, StepData } from '@/lib/flows/types';

function trimmed(modules: ModuleSchemas, slug: string, data: StepData): StepData {
  const module = modules[slug];
  return module ? keepKnownAnswers(module.steps, data) : {};
}

function clientBuild(def: FlowDefinition, modules: ModuleSchemas, build: Build): Build {
  const kept: Build['modules'] = {};
  for (const entry of def.layouts[build.type]) {
    const data = build.modules[entry.key];
    if (data) kept[entry.key] = trimmed(modules, entry.module, data);
  }
  return { ...build, modules: kept };
}

export function clientVisibleAnswers(def: FlowDefinition, modules: ModuleSchemas, answers: FlowAnswers): FlowAnswers {
  return {
    start: trimmed(modules, def.start, answers.start),
    services: { ...answers.services },
    furnished: trimmed(modules, def.furnished, answers.furnished),
    waferPrep: answers.waferPrep && trimmed(modules, def.waferPrep, answers.waferPrep),
    builds: answers.builds.map((build) => clientBuild(def, modules, build)),
    ending: trimmed(modules, def.ending, answers.ending),
  };
}
