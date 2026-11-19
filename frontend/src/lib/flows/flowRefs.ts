// Finds every cross-section reference (conditions, option conditions, links and rules) and the module field it reads.
import { refsOfRule, refsOfShowIf } from '@/lib/forms/ruleRefs';
import type { ShowIfCondition } from '@/lib/forms/types';
import type { FlowDefinition, ModuleSeed } from '@/lib/flows/types';

export interface FieldTarget { module: string; stepId: string; fieldId: string }
export interface ScopedRef { from: string; ref: string; targets: FieldTarget[] }

function collectRefs(def: FlowDefinition, seeds: ModuleSeed[]): Array<{ from: string; ref: string }> {
  const out: Array<{ from: string; ref: string }> = [];
  const push = (from: string, showIf: ShowIfCondition | undefined) => {
    for (const ref of refsOfShowIf(showIf)) out.push({ from, ref });
  };
  for (const [type, entries] of Object.entries(def.layouts)) {
    for (const entry of entries) push(`layout:${type}:${entry.key}`, entry.showIf);
  }
  for (const seed of seeds) {
    for (const step of seed.steps) {
      push(seed.slug, step.showIf);
      for (const rule of step.rules ?? []) {
        for (const ref of refsOfRule(rule)) out.push({ from: seed.slug, ref });
      }
      for (const field of step.fields) {
        push(seed.slug, field.showIf);
        for (const option of field.options ?? []) push(seed.slug, option.showIf);
        if (field.linkedTo) {
          for (const ref of [field.linkedTo.ref, ...refsOfShowIf(field.linkedTo.when)]) out.push({ from: seed.slug, ref });
        }
        for (const child of field.children ?? []) push(seed.slug, child.showIf);
      }
    }
  }
  return out;
}

function fixedSectionModule(def: FlowDefinition, section: string): string | undefined {
  if (section === 'start') return def.start;
  if (section === 'furnished') return def.furnished;
  if (section === 'waferPrep') return def.waferPrep;
  return undefined;
}

function buildTargets(def: FlowDefinition, from: string, key: string, stepId: string, fieldId: string): FieldTarget[] {
  const types = from.startsWith('layout:')
    ? [from.split(':')[1]]
    : Object.keys(def.layouts);
  const targets: FieldTarget[] = [];
  for (const type of types) {
    const entries = def.layouts[type as keyof typeof def.layouts];
    const entry = entries.find((e) => e.key === key);
    if (!entry) continue;
    if (!from.startsWith('layout:') && !entries.some((e) => e.module === from)) continue;
    const target = { module: entry.module, stepId, fieldId };
    if (!targets.some((t) => t.module === target.module && t.stepId === stepId && t.fieldId === fieldId)) {
      targets.push(target);
    }
  }
  return targets;
}

function targetsOf(def: FlowDefinition, from: string, ref: string): FieldTarget[] {
  const parts = ref.split('.');
  const [p0, p1, p2, p3] = parts;
  if (parts.length === 3 && p1 && p2) {
    const module = fixedSectionModule(def, p0);
    return module ? [{ module, stepId: p1, fieldId: p2 }] : [];
  }
  if (parts.length === 4 && p0 === 'build' && p1 && p2 && p3) {
    return buildTargets(def, from, p1, p2, p3);
  }
  // An order-wide total reads the field of every build type that has the key.
  if (parts.length === 4 && p0 === 'builds' && p1 && p2 && p3) {
    return Object.keys(def.layouts).flatMap((type) => buildTargets(def, `layout:${type}:${p1}`, p1, p2, p3));
  }
  return [];
}

export function scopedRefsOf(def: FlowDefinition, seeds: ModuleSeed[]): ScopedRef[] {
  return collectRefs(def, seeds)
    .filter(({ ref }) => ref.split('.').length >= 3 && !ref.startsWith('build.meta.'))
    .map(({ from, ref }) => ({ from, ref, targets: targetsOf(def, from, ref) }));
}
