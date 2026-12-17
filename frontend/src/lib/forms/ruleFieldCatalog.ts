// Lists selectable scalar fields from the current form and the build sheet
// flow modules, keyed by the dotted reference syntax used by scopedRefs.ts.
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { ModuleSeed } from '@/lib/flows/types';
import type { FieldType, FormField, FormStep } from './types';

export interface RuleFieldOption {
  ref: string;
  label: string;
  type: FieldType;
  units?: string[];
  localFieldId?: string;
}

const isSelectableField = (field: FormField): boolean => field.type !== 'info' && field.type !== 'group';

function toOption(ref: string, label: string, field: FormField, localFieldId?: string): RuleFieldOption {
  const units = field.units?.map((u) => u.value);
  return {
    ref,
    label,
    type: field.type,
    ...(units && units.length > 0 ? { units } : {}),
    ...(localFieldId ? { localFieldId } : {}),
  };
}

function appendSteps(
  items: RuleFieldOption[],
  seen: Set<string>,
  prefix: string | null,
  scopeLabel: string,
  steps: readonly FormStep[],
  localStepId?: string,
): void {
  for (const step of steps) {
    for (const field of step.fields) {
      if (!isSelectableField(field)) continue;
      const ref = prefix ? `${prefix}.${step.id}.${field.id}` : `${step.id}.${field.id}`;
      if (seen.has(ref)) continue;
      seen.add(ref);
      const localFieldId = step.id === localStepId ? field.id : undefined;
      items.push(toOption(ref, `${scopeLabel} / ${step.title} / ${field.label}`, field, localFieldId));
    }
  }
}

export function buildRuleFieldCatalog(
  currentStep: FormStep,
  allSteps: readonly FormStep[],
  modules: readonly ModuleSeed[] = BUILD_SHEET_MODULES,
): RuleFieldOption[] {
  const items: RuleFieldOption[] = [];
  const seen = new Set<string>();
  appendSteps(items, seen, null, 'This form', allSteps, currentStep.id);

  const bySlug = new Map<string, ModuleSeed>(modules.map((mod) => [mod.slug, mod]));
  const scopedModules: Array<{ prefix: string; slug: string }> = [
    { prefix: 'start', slug: BUILD_SHEET_FLOW.start },
    { prefix: 'furnished', slug: BUILD_SHEET_FLOW.furnished },
    { prefix: 'waferPrep', slug: BUILD_SHEET_FLOW.waferPrep },
    ...Object.values(BUILD_SHEET_FLOW.layouts)
      .flat()
      .map((entry) => ({ prefix: `build.${entry.key}`, slug: entry.module })),
  ];

  for (const { prefix, slug } of scopedModules) {
    const mod = bySlug.get(slug);
    if (mod) appendSteps(items, seen, prefix, mod.name, mod.steps);
  }
  return items;
}

export function findRuleField(catalog: readonly RuleFieldOption[], ref: string): RuleFieldOption | undefined {
  return catalog.find((item) => item.ref === ref);
}
