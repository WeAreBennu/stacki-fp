// Linked fields (#120): a field that repeats a value asked earlier takes it
// from the source while the link is active. Active means the link's `when`
// holds and the source has an answer. The same functions run in the runner
// and on the server, which stores the source value at submit.
import type { EvaluationContext, FormField, FormStep } from './types';
import { evaluateConditions } from './conditionalLogic';
import { evaluateOperator } from './operators';
import { isBlank } from './ruleOperands';
import { isUnitValue, toComparable } from './unitValues';
import { resolveReference } from '@/lib/flows/scopedRefs';

export type LinkState =
  | { kind: 'none' }
  | { kind: 'linked'; value: unknown }
  // The user typed a value before the source had one: confirm before replacing.
  | { kind: 'pending'; value: unknown; previous: unknown };

// The source value, in the shape the linked field stores.
export function linkValue(field: FormField, context: EvaluationContext): unknown {
  const link = field.linkedTo;
  if (!link || !evaluateConditions(link.when, context)) return undefined;
  const value = resolveReference(link.ref, context);
  if (isBlank(value)) return undefined;
  if (field.type === 'unit' && typeof value === 'number' && link.unit) return { value, unit: link.unit };
  return value;
}

// Equal answers, with unit values equal when they are the same amount up to
// float rounding (7 mil and 177.8 um).
function sameAnswer(a: unknown, b: unknown): boolean {
  if (!isUnitValue(a) || !isUnitValue(b)) return evaluateOperator(a, 'eq', b);
  return Math.abs(toComparable(a) - toComparable(b)) <= 1e-9 * Math.max(1, Math.abs(toComparable(b)));
}

export function linkState(field: FormField, stored: unknown, context: EvaluationContext): LinkState {
  const value = linkValue(field, context);
  if (value === undefined) return { kind: 'none' };
  if (isBlank(stored) || sameAnswer(stored, value)) return { kind: 'linked', value };
  return { kind: 'pending', value, previous: stored };
}

// The step's data with every active link holding its source value. `confirmed`
// false keeps a differing value the user has not yet agreed to replace.
export function applyLinks(
  step: FormStep,
  context: EvaluationContext,
  confirmed: boolean,
): Record<string, unknown> {
  const stepData: Record<string, unknown> = { ...(context.formData[step.id] ?? {}) };
  for (const field of step.fields) {
    const state = linkState(field, stepData[field.id], context);
    if (state.kind === 'linked' || (state.kind === 'pending' && confirmed)) stepData[field.id] = state.value;
  }
  return stepData;
}

// Fields whose source changed under a value the user typed: Next waits until
// they confirm the source value.
export function pendingLinkErrors(
  fields: readonly FormField[],
  stepData: Record<string, unknown>,
  context: EvaluationContext,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (linkState(field, stepData[field.id], context).kind === 'pending') {
      errors[field.id] = `Confirm the value from ${field.linkedTo?.source}`;
    }
  }
  return errors;
}

const FIXED_SECTIONS = new Set(['start', 'furnished', 'waferPrep']);

// The fixed section a link reads from, for the "Open" button; build sections
// share the page, so they need none.
export function linkSection(field: FormField): 'start' | 'furnished' | 'waferPrep' | undefined {
  const root = field.linkedTo?.ref.split('.')[0] ?? '';
  return FIXED_SECTIONS.has(root) ? (root as 'start' | 'furnished' | 'waferPrep') : undefined;
}

// The target field id inside a fixed-section link ref (section.step.field).
export function linkField(field: FormField): string | undefined {
  const parts = field.linkedTo?.ref.split('.') ?? [];
  return parts.length >= 3 ? parts[2] : undefined;
}
