// Teardown for the QA suite (service role), plus the one long-lived fixture.
// audit_log and submission_versions are append-only by design (triggers),
// so rows written there are never deleted.

import type { FormStep } from '../../../../src/lib/forms/types';
import { createForm, createSubmission, submissionsFor, versions } from './data';
import { rest, storage } from './db';

type FormData = Record<string, Record<string, unknown>>;

export async function removeUploads(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await storage('object/build-sheets', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefixes: paths }),
  });
}

// Deletes each form with its submissions, drafts and grants. A submission
// with version history cannot be deleted, so if one exists it stays and
// the form is soft-deleted instead (hidden from every form list).
export async function removeForms(ids: string[]): Promise<void> {
  for (const formId of ids) {
    const subs = await submissionsFor(formId);
    const versioned = new Set((await Promise.all(subs.map(s => versions(s.id)))).flat().map(v => v.submission_id));
    for (const s of subs.filter(s => !versioned.has(s.id))) {
      await rest(`build_sheets?id=eq.${s.id}`, { method: 'DELETE' });
    }
    if (versioned.size === 0) {
      await rest(`form_schemas?id=eq.${formId}`, { method: 'DELETE' });
      continue;
    }
    await rest(`form_drafts?form_id=eq.${formId}`, { method: 'DELETE' });
    await rest(`form_permissions?form_id=eq.${formId}`, { method: 'DELETE' });
    await rest(`form_schemas?id=eq.${formId}`, {
      method: 'PATCH', body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    });
  }
}

// A form_data edit writes a submission_versions row, which makes its
// submission undeletable. So the version-history test reuses this one
// long-lived fixture instead of leaving a new undeletable row every run.
const VERSIONED_FIXTURE = 'e2e-fixture versioned submission';

export async function versionedFixture(steps: FormStep[], formData: FormData): Promise<string> {
  const [form] = await rest<{ id: string }[]>(`form_schemas?name=eq.${encodeURIComponent(VERSIONED_FIXTURE)}`);
  const formId = form?.id ?? (await createForm(VERSIONED_FIXTURE, steps));
  const [existing] = await submissionsFor(formId);
  const id = existing?.id ?? (await createSubmission(formId, 'client1@acme.example.com', formData));
  const now = new Date().toISOString();
  await rest(`form_schemas?id=eq.${formId}`, { method: 'PATCH', body: JSON.stringify({ deleted_at: now }) });
  // Keep it on page 1 of /admin/submissions, which sorts by created_at.
  await rest(`build_sheets?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ created_at: now }) });
  return id;
}
