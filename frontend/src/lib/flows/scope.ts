// Builds the FlowScope a section's conditions read from: the shared answers,
// plus the build's meta and module data when the section belongs to a build.
import { dieFromOf } from '@/lib/flows/builds';
import type { Build, FlowAnswers, FlowScope } from '@/lib/flows/types';

export function buildScope(answers: FlowAnswers, build?: Build): FlowScope {
  const scope: FlowScope = {
    start: answers.start,
    furnished: answers.furnished,
    waferPrep: answers.waferPrep,
  };
  if (!build) return scope;
  return {
    ...scope,
    build: {
      meta: {
        type: build.type,
        name: build.name,
        dieArrival: build.dieArrival,
        dieFrom: dieFromOf(build),
      },
      modules: build.modules,
    },
  };
}
