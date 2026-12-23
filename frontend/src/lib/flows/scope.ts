// Builds the FlowScope a section's conditions read from: the shared answers,
// plus the build's meta and module data when the section belongs to a build.
import { dieFromOf } from '@/lib/flows/builds';
import { glassLidsOf } from '@/lib/flows/glassLids';
import type { Build, FlowAnswers, FlowScope } from '@/lib/flows/types';

export function buildScope(answers: FlowAnswers, build?: Build): FlowScope {
  const scope: FlowScope = {
    start: answers.start,
    furnished: answers.furnished,
    waferPrep: answers.waferPrep,
  };
  // Only sections outside a build read order-wide totals over the builds.
  if (!build) return { ...scope, builds: answers.builds.map((b) => b.modules) };
  return {
    ...scope,
    build: {
      meta: {
        type: build.type,
        name: build.name,
        dieArrival: build.dieArrival,
        dieFrom: dieFromOf(build),
        glassLids: glassLidsOf(build.modules),
      },
      modules: build.modules,
    },
  };
}
