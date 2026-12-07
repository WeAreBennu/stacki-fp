import { SOURCE_FORMS, type SourceForm, type SourceFormMapping } from './types';

// The source forms any step of a module covers, in form order. Empty for a
// slug the mapping does not know.
export function formsForModule(mapping: SourceFormMapping, slug: string): SourceForm[] {
  const steps = Object.values(mapping[slug] ?? {});
  const covered = new Set(steps.flat().flatMap((source) => source.forms));
  return SOURCE_FORMS.filter((form) => covered.has(form));
}
