// Resolves dotted field references used in conditions.
// Two parts read formData; scoped sections and build modules read the flow scope.

import type { EvaluationContext } from '@/lib/forms/types';
import type { BuildMeta } from './types';

const FIXED_SECTIONS = new Set(['start', 'furnished', 'waferPrep']);
const META_KEYS = new Set<keyof BuildMeta>(['type', 'name', 'dieArrival', 'dieFrom', 'glassLids']);

export function resolveReference(ref: string, context: EvaluationContext): unknown {
  const parts = ref.split('.');
  const [p0, p1, p2, p3] = parts;

  if (parts.length === 2 && p0 && p1) {
    return context.formData[p0]?.[p1];
  }

  if (parts.length === 3 && p0 && p1 && p2 && FIXED_SECTIONS.has(p0)) {
    const section = context.scope?.[p0 as 'start' | 'furnished' | 'waferPrep'];
    return (section as Record<string, Record<string, unknown>> | null | undefined)?.[p1]?.[p2];
  }

  // Without a build (the module preview) there are no lids, so marking shows as usual.
  if (ref === 'build.meta.glassLids') return context.scope?.build?.meta.glassLids ?? 'none';

  if (parts.length === 3 && p0 === 'build' && p1 === 'meta' && p2 && META_KEYS.has(p2 as keyof BuildMeta)) {
    return context.scope?.build?.meta[p2 as keyof BuildMeta];
  }

  if (parts.length === 4 && p0 === 'build' && p1 && p1 !== 'meta' && p2 && p3) {
    return context.scope?.build?.modules[p1]?.[p2]?.[p3];
  }

  // Every build's value of one field, in build order (#200): read by a rule
  // operand with aggregate "total". Sections inside a build see none.
  if (parts.length === 4 && p0 === 'builds' && p1 && p2 && p3) {
    return context.scope?.builds?.map((modules) => modules[p1]?.[p2]?.[p3]);
  }

  console.warn(`Invalid field reference: ${ref}`);
  return undefined;
}
