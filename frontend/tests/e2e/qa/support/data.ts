// Fixture arrangement and lookups for the QA suite (service role).
// Every form the suite creates is named with RUN_ID; teardown is in
// cleanup.ts.

import type { FormKind, FormStep } from '../../../../src/lib/forms/types';
import { slugify } from '../../../../src/lib/forms/slug';
import { profileByEmail, rest } from './db';

type FormData = Record<string, Record<string, unknown>>;

// The builder edits only modules (and the flow), so a fixture the builder
// opens is created with kind 'module'.
export async function createForm(name: string, steps: FormStep[], kind: FormKind = 'form'): Promise<string> {
  const { id: created_by } = await profileByEmail('dev1@qp.local');
  const [row] = await rest<{ id: string }[]>('form_schemas', {
    method: 'POST',
    body: JSON.stringify({ name, slug: slugify(name), description: `${name} (QA fixture)`, version: 1, kind, created_by, schema: { steps } }),
  });
  return row.id;
}

// Page URL for a form: routed by slug, never by id (AGENTS.md).
export async function formPath(formId: string, edit = false): Promise<string> {
  const [row] = await rest<{ slug: string }[]>(`form_schemas?id=eq.${formId}&select=slug`);
  if (!row) throw new Error(`no form ${formId}`);
  return edit ? `/dev/forms/${row.slug}/edit` : `/forms/${row.slug}`;
}

export async function createSubmission(
  formId: string, email: string, formData: FormData, status = 'submitted',
): Promise<string> {
  const { id: user_id } = await profileByEmail(email);
  const [row] = await rest<{ id: string }[]>('build_sheets', {
    method: 'POST',
    body: JSON.stringify({ form_schema_id: formId, user_id, form_data: formData, status }),
  });
  return row.id;
}

export async function createDraft(formId: string, email: string, data: FormData): Promise<void> {
  const { id: user_id } = await profileByEmail(email);
  await rest('form_drafts', {
    method: 'POST',
    body: JSON.stringify({ form_id: formId, user_id, current_step: 0, data }),
  });
}

export const submission = async (id: string) => (await rest<any[]>(`build_sheets?id=eq.${id}`))[0];
export const submissionsFor = (formId: string) => rest<any[]>(`build_sheets?form_schema_id=eq.${formId}`);
export const drafts = (formId: string, userId: string) =>
  rest<any[]>(`form_drafts?form_id=eq.${formId}&user_id=eq.${userId}`);
export const versions = (id: string) => rest<any[]>(`submission_versions?submission_id=eq.${id}`);
export const auditFor = (id: string) => rest<any[]>(`audit_log?resource_id=eq.${id}&order=created_at.asc`);
export const formsNamed = (name: string) =>
  rest<any[]>(`form_schemas?name=eq.${encodeURIComponent(name)}&deleted_at=is.null`);
