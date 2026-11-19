// Every field reference inside one form or module (#123): conditions,
// calculations, links, rules and sum checks. The builder uses it to show
// "used by" per field, to block deleting a field something still reads, and
// to list broken references before a save.
import { parseFormula, formulaRefs } from './formula';
import { refsOfRule, refsOfShowIf } from './ruleRefs';
import type { FormField, FormStep } from './types';

// flow: another module of the build sheet reads the field (#123).
export type ReferenceKind = 'condition' | 'calculation' | 'link' | 'rule' | 'sum' | 'flow';

export interface FieldReference {
  kind: ReferenceKind;
  // Who holds the reference, in words: 'Field "Wire size"', 'Step "Dicing"', 'Rule "..."'.
  by: string;
  // The step holding it, and the field when a field holds it.
  stepId: string;
  fieldId?: string;
  ref: string;
}

function safeFormulaRefs(formula: string): string[] {
  try {
    return formulaRefs(parseFormula(formula));
  } catch {
    return [];
  }
}

function fieldRefs(stepId: string, field: FormField): FieldReference[] {
  const at = (kind: ReferenceKind, by: string) => (ref: string): FieldReference => ({ kind, by, stepId, fieldId: field.id, ref });
  const name = `Field "${field.label}"`;
  const calc = field.calculate;
  return [
    ...refsOfShowIf(field.showIf).map(at('condition', name)),
    ...(field.options ?? []).flatMap((option) =>
      refsOfShowIf(option.showIf).map(at('condition', `Option "${option.label}" of field "${field.label}"`))),
    ...(field.children ?? []).flatMap((child) =>
      refsOfShowIf(child.showIf).map(at('condition', `Field "${field.label} / ${child.label}"`))),
    ...(calc ? [...new Set([...calc.dependencies, ...safeFormulaRefs(calc.formula)])].map(at('calculation', name)) : []),
    ...(field.linkedTo ? [field.linkedTo.ref, ...refsOfShowIf(field.linkedTo.when)].map(at('link', name)) : []),
    ...(field.validation?.sumOf ? [`${stepId}.${field.validation.sumOf.equalsField}`].map(at('sum', name)) : []),
  ];
}

function stepRefs(step: FormStep): FieldReference[] {
  const own = (kind: ReferenceKind, by: string) => (ref: string): FieldReference => ({ kind, by, stepId: step.id, ref });
  return [
    ...refsOfShowIf(step.showIf).map(own('condition', `Step "${step.title}"`)),
    ...(step.rules ?? []).flatMap((rule) =>
      [`${step.id}.${rule.field.split('.')[0]}`, ...refsOfRule(rule)].map(own('rule', `Rule "${rule.message}"`))),
    ...step.fields.flatMap((field) => fieldRefs(step.id, field)),
  ];
}

export function referencesIn(steps: readonly FormStep[]): FieldReference[] {
  return steps.flatMap(stepRefs);
}

// A reference into this form: "<step>.<field>", or "<step>.<group>.<...>".
// Row ("row.x"), cross-section and build refs have a different first part.
const isLocal = (ref: string, steps: readonly FormStep[]) => steps.some((step) => ref.startsWith(`${step.id}.`));

// What reads the field, leaving out the field's own settings.
export function usagesOf(steps: readonly FormStep[], stepId: string, fieldId: string): FieldReference[] {
  const target = `${stepId}.${fieldId}`;
  return referencesIn(steps).filter(
    (r) => (r.ref === target || r.ref.startsWith(`${target}.`)) && !(r.stepId === stepId && r.fieldId === fieldId),
  );
}

// The fields of a step that something outside the step reads.
export function stepUsages(steps: readonly FormStep[], step: FormStep): FieldReference[] {
  return step.fields.flatMap((field) => usagesOf(steps, step.id, field.id).filter((r) => r.stepId !== step.id));
}

// Local references whose step or field does not exist.
export function brokenReferences(steps: readonly FormStep[]): FieldReference[] {
  const exists = (ref: string) => {
    const [stepId, fieldId] = ref.split('.');
    return steps.some((step) => step.id === stepId && step.fields.some((field) => field.id === fieldId));
  };
  const looksLocal = (ref: string) => ref.split('.').length === 2 && !ref.startsWith('row.');
  // Sum targets have their own check (groupSchemaRefs: same step only).
  return referencesIn(steps).filter((r) => r.kind !== 'sum' && (isLocal(r.ref, steps) || looksLocal(r.ref)) && !exists(r.ref));
}

export function describeReferences(references: readonly FieldReference[]): string {
  return references.map((r) => `${r.by} (${r.kind}) reads ${r.ref}`).join('; ');
}
