// Finds branching questions across a flow (any field referenced by a showIf)
// and checks for unanswered visible branching questions that block Next/Submit.
import { sectionData } from '@/lib/flows/answers';
import type { PageErrors, PageStep } from '@/lib/flows/pageSteps';
import { linkedSectionData } from '@/lib/flows/sectionLinks';
import { servicesErrors } from '@/lib/flows/validateSection';
import type { FlowAnswers, FlowDefinition, ModuleSchemas, Section } from '@/lib/flows/types';
import { evaluateConditions, shouldShowField } from '@/lib/forms/conditionalLogic';
import { refsOfShowIf } from '@/lib/forms/ruleRefs';
import type { EvaluationContext, FormField, ShowIfCondition } from '@/lib/forms/types';
import { isUnitValue, numberOf } from '@/lib/forms/unitValues';

function fixedModule(def: FlowDefinition, key: string): string | undefined {
  if (key === 'start') return def.start;
  if (key === 'furnished') return def.furnished;
  if (key === 'waferPrep') return def.waferPrep;
  return undefined;
}

function addBuildTargets(
  def: FlowDefinition,
  from: string,
  key: string,
  stepId: string,
  fieldId: string,
  out: Set<string>,
): void {
  const types = from.startsWith('layout:') ? [from.split(':')[1]] : Object.keys(def.layouts);
  for (const type of types) {
    const entries = def.layouts[type as keyof typeof def.layouts];
    const entry = entries.find((e) => e.key === key);
    if (!entry) continue;
    if (!from.startsWith('layout:') && !entries.some((e) => e.module === from)) continue;
    out.add(`${entry.module}:${stepId}.${fieldId}`);
  }
}

function addRefTargets(def: FlowDefinition, from: string, ref: string, out: Set<string>): void {
  const parts = ref.split('.');
  const [p0, p1, p2, p3] = parts;
  if (parts.length === 2 && !from.startsWith('layout:')) {
    out.add(`${from}:${p0}.${p1}`);
    return;
  }
  if (parts.length === 3) {
    const mod = fixedModule(def, p0);
    if (mod) out.add(`${mod}:${p1}.${p2}`);
    return;
  }
  if (parts.length === 4 && p0 === 'build') {
    addBuildTargets(def, from, p1, p2, p3, out);
    return;
  }
  if (parts.length === 4 && p0 === 'builds') {
    for (const type of Object.keys(def.layouts)) {
      addBuildTargets(def, `layout:${type}:${p1}`, p1, p2, p3, out);
    }
  }
}

function collectShowIf(def: FlowDefinition, from: string, showIf: ShowIfCondition | undefined, out: Set<string>): void {
  for (const ref of refsOfShowIf(showIf)) addRefTargets(def, from, ref, out);
}

// Canonical keys "<moduleSlug>:<stepId>.<fieldId>" for every field any showIf reads.
export function branchingFieldsOf(def: FlowDefinition, modules: ModuleSchemas): ReadonlySet<string> {
  const out = new Set<string>();
  for (const [type, entries] of Object.entries(def.layouts)) {
    for (const entry of entries) collectShowIf(def, `layout:${type}:${entry.key}`, entry.showIf, out);
  }
  for (const mod of Object.values(modules)) {
    for (const step of mod.steps) {
      collectShowIf(def, mod.slug, step.showIf, out);
      for (const field of step.fields) {
        collectShowIf(def, mod.slug, field.showIf, out);
        for (const option of field.options ?? []) collectShowIf(def, mod.slug, option.showIf, out);
        for (const child of field.children ?? []) collectShowIf(def, mod.slug, child.showIf, out);
        collectShowIf(def, mod.slug, field.linkedTo?.when, out);
      }
    }
  }
  return out;
}

export function isFieldUnanswered(value: unknown): boolean {
  if (Array.isArray(value)) return value.length === 0;
  if (isUnitValue(value)) return numberOf(value.value) === null;
  return value === undefined || value === null || value === '';
}

function requiredMessage(field: FormField): string {
  return field.validation?.requiredMessage || `${field.label} is required`;
}

export function blockingSectionErrors(
  section: Section,
  answers: FlowAnswers,
  branching: ReadonlySet<string>,
): Record<string, string> {
  if (section.path === 'services') return servicesErrors(answers);
  const errors: Record<string, string> = {};
  const formData = linkedSectionData(section.steps, sectionData(answers, section.path), section.scope, true);
  const context: EvaluationContext = { formData, currentStep: 0, scope: section.scope };

  for (const step of section.steps) {
    if (!evaluateConditions(step.showIf, context)) continue;
    const stepValues = formData[step.id] ?? {};
    for (const field of step.fields) {
      if (field.type === 'info' || field.calculate || field.validation?.required === false || !evaluateConditions(field.showIf, context)) continue;
      if (!branching.has(`${section.module}:${step.id}.${field.id}`)) continue;
      if (isFieldUnanswered(stepValues[field.id])) {
        errors[`${step.id}.${field.id}`] = requiredMessage(field);
      }
    }
  }
  return errors;
}

export function blockingPageErrors(steps: readonly PageStep[], branching: ReadonlySet<string>): PageErrors {
  const errors: PageErrors = {};
  for (const entry of steps) {
    const found: Record<string, string> = {};
    const stepValues = entry.data[entry.step.id] ?? {};
    for (const field of entry.step.fields) {
      if (field.type === 'info' || field.calculate || field.validation?.required === false || !shouldShowField(field, entry.context)) continue;
      if (!branching.has(`${entry.section.module}:${entry.step.id}.${field.id}`)) continue;
      if (isFieldUnanswered(stepValues[field.id])) {
        found[field.id] = requiredMessage(field);
      }
    }
    if (Object.keys(found).length > 0) errors[entry.key] = found;
  }
  return errors;
}
