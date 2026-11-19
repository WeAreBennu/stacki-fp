// Internal (QP only) steps and fields (#121). Clients never receive them:
// the server strips them from the schema and from the answers it returns, and
// refuses them in what a client posts. Staff (admin, developer) see them all.
import type { FormStep } from './types';

type StepData = Record<string, Record<string, unknown>>;

const internalFieldIds = (step: FormStep): Set<string> =>
  new Set(step.fields.filter((field) => field.internal).map((field) => field.id));

export function hasInternal(steps: readonly FormStep[]): boolean {
  return steps.some((step) => step.internal || step.fields.some((field) => field.internal));
}

// The steps a client sees: internal steps and fields left out, and with them
// the rules anchored on an internal field.
export function clientSteps(steps: readonly FormStep[]): FormStep[] {
  return steps
    .filter((step) => !step.internal)
    .map((step) => {
      const hidden = internalFieldIds(step);
      if (hidden.size === 0) return step;
      const fields = step.fields.filter((field) => !hidden.has(field.id));
      const rules = step.rules?.filter((rule) => !hidden.has(rule.field.split('.')[0]));
      return { ...step, fields, ...(rules ? { rules } : {}) };
    });
}

// Splits answers into what a client may see and the internal values.
function split(steps: readonly FormStep[], data: StepData): { client: StepData; internal: StepData } {
  const byId = new Map(steps.map((step) => [step.id, step]));
  const client: StepData = {};
  const internal: StepData = {};
  for (const [stepId, values] of Object.entries(data)) {
    const step = byId.get(stepId);
    if (step?.internal) {
      internal[stepId] = values;
      continue;
    }
    const hidden = step ? internalFieldIds(step) : new Set<string>();
    for (const [fieldId, value] of Object.entries(values)) {
      const target = hidden.has(fieldId) ? internal : client;
      (target[stepId] ??= {})[fieldId] = value;
    }
    client[stepId] ??= {};
  }
  return { client, internal };
}

export function withoutInternalAnswers(steps: readonly FormStep[], data: StepData): StepData {
  return split(steps, data).client;
}

export function internalAnswersOf(steps: readonly FormStep[], data: StepData): StepData {
  return split(steps, data).internal;
}

// A client's answers with the stored internal values kept, so a client save
// or submit never drops what QP entered.
export function withStoredInternal(steps: readonly FormStep[], clientData: StepData, stored: StepData): StepData {
  const out: StepData = { ...clientData };
  for (const [stepId, values] of Object.entries(internalAnswersOf(steps, stored))) {
    out[stepId] = { ...out[stepId], ...values };
  }
  return out;
}

// Sets or clears the flag; a saved field or step never carries `internal: false`.
export function setInternal<T extends { internal?: boolean }>(item: T, internal: boolean): T {
  const { internal: _dropped, ...rest } = item;
  return (internal ? { ...rest, internal: true } : rest) as T;
}

// The internal part of a schema, for the staff editor: internal steps whole,
// and in other steps only their internal fields. Steps left empty are dropped.
export function internalSteps(steps: readonly FormStep[]): FormStep[] {
  return steps.flatMap((step) => {
    if (step.internal) return [step];
    const fields = step.fields.filter((field) => field.internal);
    return fields.length > 0 ? [{ id: step.id, title: step.title, fields }] : [];
  });
}
