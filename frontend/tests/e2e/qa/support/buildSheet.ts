// Fixtures for the build sheet flow spec (service role): the flow row, the
// latest module revisions, client drafts, and a complete order built from
// the seeded module schemas so the spec can focus on the flow itself.

import type { FormField, FormStep } from '../../../../src/lib/forms/types';
import type { FlowAnswers, FlowPosition, ModulePins, ModuleSchemas, StepData } from '../../../../src/lib/flows/types';
import { BUILD_SHEET_FLOW } from '../../../../src/lib/flows/buildSheet';
import { activeModules } from '../../../../src/lib/flows/activeModules';
import { setSectionData } from '../../../../src/lib/flows/answers';
import { clientModules } from '../../../../src/lib/flows/clientModules';
import { withItarAnswer } from '../../../../src/lib/flows/itar';
import { resolveFlow } from '../../../../src/lib/flows/resolveFlow';
import { validateFlowSubmission } from '../../../../src/lib/flows/validateFlowSubmission';
import { profileByEmail, rest } from './db';

export const CLIENT = 'client1@acme.example.com';

export async function flowFormId(): Promise<string> {
  const [row] = await rest<{ id: string }[]>('form_schemas?slug=eq.build-sheet&kind=eq.flow&select=id');
  if (!row) throw new Error('No build-sheet flow row: run scripts/seed-build-sheet-modules.ts');
  return row.id;
}

// The latest revision of every module, as the load API would pin them.
export async function latestModules(): Promise<{ modules: ModuleSchemas; pins: ModulePins }> {
  const rows = await rest<{ id: string; slug: string }[]>('form_schemas?kind=eq.module&deleted_at=is.null&select=id,slug');
  const modules: ModuleSchemas = {};
  const pins: ModulePins = {};
  for (const { id, slug } of rows) {
    const [v] = await rest<{ revision: number; name: string; schema: { steps: FormStep[] } }[]>(
      `form_schema_versions?form_schema_id=eq.${id}&select=revision,name,schema&order=revision.desc&limit=1`,
    );
    modules[slug] = { slug, name: v.name, revision: v.revision, steps: v.schema.steps };
    pins[slug] = v.revision;
  }
  return { modules, pins };
}

function sample(field: FormField): unknown {
  const first = field.options?.[0]?.value;
  // The street must be narrower than the index.
  if (field.id === 'street_width') return { value: 50, unit: 'um' };
  switch (field.type) {
    case 'number': return 1;
    case 'email': return 'qa@example.com';
    case 'date': return '2026-10-21';
    case 'unit': return { value: 100, unit: field.units?.[0]?.value ?? 'um' };
    case 'radio': case 'select': return first;
    case 'checkbox': return first === undefined ? true : [first];
    case 'file': return [{ path: 'qa/e2e-build-sheet.pdf', name: 'e2e-build-sheet.pdf', size: 1 }];
    case 'group': return [Object.fromEntries((field.children ?? []).map(c => [c.id, sample(c)]))];
    default: return 'QA';
  }
}

// Every question of every step filled; hidden ones are pruned by the validator.
// Info blocks hold no answer, so the validator refuses one.
export function fillSteps(steps: FormStep[]): StepData {
  return Object.fromEntries(
    steps.map(step => [step.id, Object.fromEntries(step.fields.filter(f => !f.calculate && f.type !== 'info').map(f => [f.id, sample(f)]))]),
  );
}

// An order with only Start filled in. ITAR is answered No: a Yes switches file
// uploads off for the whole build sheet.
export function withStart(modules: ModuleSchemas, answers: FlowAnswers): FlowAnswers {
  return withItarAnswer({ ...answers, start: fillSteps(modules['shared-start'].steps) }, 'no');
}

// Fills every section the client sees of the given order, then checks it
// validates. QP-only fields are left out: an order holding one is refused.
export function completeAnswers(allModules: ModuleSchemas, answers: FlowAnswers): FlowAnswers {
  const modules = clientModules(activeModules(allModules));
  let out = withStart(modules, answers);
  for (const section of resolveFlow(BUILD_SHEET_FLOW, modules, out)) {
    if (section.path !== 'services' && section.path !== 'start') out = setSectionData(out, section.path, fillSteps(section.steps));
  }
  const result = validateFlowSubmission(BUILD_SHEET_FLOW, modules, out);
  if (!result.valid) throw new Error(`completeAnswers left errors: ${JSON.stringify(result.errors)}`);
  return out;
}

export async function clientDraft(formId: string): Promise<
  { data: FlowAnswers; module_revisions: ModulePins; flow_position: FlowPosition } | undefined
> {
  const { id } = await profileByEmail(CLIENT);
  return (await rest<any[]>(`form_drafts?form_id=eq.${formId}&user_id=eq.${id}`))[0];
}

export async function putDraft(formId: string, data: FlowAnswers, pins: ModulePins, position: FlowPosition): Promise<void> {
  const { id: user_id } = await profileByEmail(CLIENT);
  await rest('form_drafts?on_conflict=form_id,user_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      form_id: formId, user_id, current_step: 0, data,
      module_revisions: pins, flow_version: BUILD_SHEET_FLOW.version, flow_position: position,
    }),
  });
}

export async function clearClient(formId: string): Promise<void> {
  const { id } = await profileByEmail(CLIENT);
  await rest(`form_drafts?form_id=eq.${formId}&user_id=eq.${id}`, { method: 'DELETE' });
  await rest(`build_sheets?form_schema_id=eq.${formId}&user_id=eq.${id}`, { method: 'DELETE' });
}

export const latestSubmission = async (formId: string) => {
  const { id } = await profileByEmail(CLIENT);
  const rows = await rest<any[]>(`build_sheets?form_schema_id=eq.${formId}&user_id=eq.${id}&order=created_at.desc&limit=1`);
  return rows[0];
};
