// Fixtures for the QP marked-up build sheet tests (QP scan of 6 sheets,
// 2026-11-18): the real module seeds, an order with every field filled with a
// valid answer, and helpers to put a sheet's paper answers (and QP's blanks)
// over it. The preview build runs these same seeds, so what QP tests there is
// what these tests check.
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import type { Build, BuildType, DieArrival, FlowAnswers, ModuleSchemas, StepData } from '@/lib/flows/types';
import type { FormField } from '@/lib/forms/types';

export const modules: ModuleSchemas = Object.fromEntries(
  BUILD_SHEET_MODULES.map((m) => [m.slug, { slug: m.slug, name: m.name, revision: 1, steps: m.steps }]),
);

const SAMPLE: Record<string, unknown> = {
  text: 'sample', textarea: 'sample', email: 'qa@example.com', tel: '5555550100', date: '2026-11-18', number: 100,
};

function valueFor(field: FormField): unknown {
  if (field.calculate) return undefined;
  // The street must be narrower than the index.
  if (field.id === 'street_width') return { value: 50, unit: 'um' };
  if (field.type === 'unit') return { value: 100, unit: field.units?.[0]?.value ?? 'um' };
  if (field.type === 'pin1_orientation') return { corner: 'top_left', rotation: '0' };
  if (field.type === 'file') return { path: `qa/${field.id}.pdf`, name: `${field.id}.pdf`, size: 1 };
  if (field.type === 'radio' || field.type === 'select') return field.options?.[0]?.value;
  if (field.type === 'checkbox') return field.options?.length ? [field.options[0].value] : true;
  if (field.type === 'group') return [Object.fromEntries((field.children ?? []).map((c) => [c.id, valueFor(c)]))];
  return SAMPLE[field.type];
}

// Every field of every step answered; hidden ones are pruned at validation.
export function filled(slug: string): StepData {
  const steps = modules[slug].steps;
  return Object.fromEntries(
    steps.map((step) => [step.id, Object.fromEntries(step.fields.map((f) => [f.id, valueFor(f)]).filter(([, v]) => v !== undefined))]),
  );
}

// Answers over a module's data, by "step.field"; undefined removes the answer.
export function answer(data: StepData, values: Record<string, unknown>): StepData {
  const out: StepData = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, { ...v }]));
  for (const [path, value] of Object.entries(values)) {
    const [stepId, fieldId] = path.split('.');
    out[stepId] = { ...out[stepId] };
    if (value === undefined) delete out[stepId][fieldId];
    else out[stepId][fieldId] = value;
  }
  return out;
}

export const BUILD_ID = 'b_qpsheet001';

export function filledBuild(type: BuildType, dieArrival: DieArrival): Build {
  const layout = BUILD_SHEET_FLOW.layouts[type];
  return {
    id: BUILD_ID, type, name: 'Build A', dieArrival,
    modules: Object.fromEntries(layout.map((entry) => [entry.key, filled(entry.module)])),
  };
}

export function filledOrder(build: Build | null, waferPrep = false): FlowAnswers {
  return {
    ...emptyAnswers(),
    start: answer(filled(BUILD_SHEET_FLOW.start), { 'order.itar': 'no' }),
    services: { waferPrep },
    furnished: filled(BUILD_SHEET_FLOW.furnished),
    waferPrep: waferPrep ? filled(BUILD_SHEET_FLOW.waferPrep) : null,
    builds: build ? [build] : [],
    ending: filled(BUILD_SHEET_FLOW.ending),
  };
}

export const withModule = (build: Build, key: string, values: Record<string, unknown>): Build => ({
  ...build, modules: { ...build.modules, [key]: answer(build.modules[key], values) },
});

export const submit = (answers: FlowAnswers) => validateFlowSubmission(BUILD_SHEET_FLOW, modules, answers);

export const buildSection = (key: string) => `build:${BUILD_ID}:${key}`;

export const um = (value: number, unit = 'um') => ({ value, unit });

// The address parts of one "ship to more than one address" row.
export const splitAddress = (street: string) => ({
  split_street: street, split_city: 'Escondido', split_state: 'CA', split_postal_code: '92025',
});

export { moduleSlugsOf };
