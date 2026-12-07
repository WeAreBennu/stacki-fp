import type { ModuleOutline, SourceFormMapping } from './types';

export interface MappingGaps {
  // "slug/step" keys a module has but the mapping lacks.
  unmapped: string[];
  // "slug/step" keys the mapping has but no module does.
  stale: string[];
}

function moduleKeys(modules: readonly ModuleOutline[]): string[] {
  return modules.flatMap((m) => m.steps.map((step) => `${m.slug}/${step.id}`));
}

function mappingKeys(mapping: SourceFormMapping): string[] {
  return Object.entries(mapping).flatMap(([slug, steps]) => Object.keys(steps).map((id) => `${slug}/${id}`));
}

// Compares module steps with the mapping, both ways.
export function mappingGaps(modules: readonly ModuleOutline[], mapping: SourceFormMapping): MappingGaps {
  const inModules = moduleKeys(modules);
  const inMapping = mappingKeys(mapping);
  return {
    unmapped: inModules.filter((key) => !inMapping.includes(key)),
    stale: inMapping.filter((key) => !inModules.includes(key)),
  };
}
