// The pinned modules as a client receives them (#121): internal (QP only)
// steps and fields left out. The runner, its validation and the client submit
// all work from these, so internal fields never show and never block.
import { clientSteps } from '@/lib/forms/internalFields';
import type { ModuleSchemas } from '@/lib/flows/types';

export function clientModules(modules: ModuleSchemas): ModuleSchemas {
  return Object.fromEntries(
    Object.entries(modules).map(([slug, module]) => [slug, { ...module, steps: clientSteps(module.steps) }]),
  );
}
