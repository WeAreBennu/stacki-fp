// The pinned modules with switched-off steps and fields left out (#123). A
// module with every step switched off drops out of the builds that use it.
import { activeSteps } from '@/lib/forms/activeSchema';
import type { ModuleSchemas } from '@/lib/flows/types';

export function activeModules(modules: ModuleSchemas): ModuleSchemas {
  return Object.fromEntries(
    Object.entries(modules).map(([slug, module]) => [slug, { ...module, steps: activeSteps(module.steps) }]),
  );
}
