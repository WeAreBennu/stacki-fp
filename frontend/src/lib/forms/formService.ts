// Form service
// Handles form schemas and drafts

import { createServerClient } from '@/lib/db/supabase';
import type { FormSchema, FormDraft, FormKind } from './types';
import type { ModulePins } from '@/lib/flows/types';
import { slugify, uniqueSlug } from './slug';
import { slugTaken } from './formRoutes';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { FormNotFoundError } from './formErrors';

const supabase = createServerClient();

export function toFormSchema(row: any): FormSchema {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    documentNumber: row.document_number ?? undefined,
    documentRevision: row.document_revision ?? undefined,
    version: row.version,
    kind: (row.kind ?? 'form') as FormKind,
    steps: row.schema.steps,
    created_at: row.created_at,
    updated_at: row.updated_at,
    created_by: row.created_by,
  };
}

// Form schemas
export async function getFormSchema(id: string): Promise<FormSchema | null> {
  const { data, error } = await supabase
    .from('form_schemas')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  return toFormSchema(data);
}

export async function listFormSchemas(): Promise<FormSchema[]> {
  const { data, error } = await supabase
    .from('form_schemas')
    .select('*')
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map(toFormSchema);
}

// The slug is generated once from the name and never changed by renames,
// so /forms/<slug> links stay valid.
export async function createFormSchema(
  schema: Omit<FormSchema, 'id' | 'slug' | 'created_at' | 'updated_at' | 'kind'> & { kind?: 'form' | 'module' }
): Promise<FormSchema> {
  const slug = await uniqueSlug(slugify(schema.name), slugTaken);
  const { data, error } = await supabase
    .from('form_schemas')
    .insert({
      name: schema.name,
      slug,
      description: schema.description,
      document_number: schema.documentNumber,
      document_revision: schema.documentRevision,
      version: schema.version,
      kind: schema.kind ?? 'form',
      schema: { steps: schema.steps },
      created_by: schema.created_by,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return toFormSchema(data);
}

// The update and its new revision are written in one transaction
// (update_form_schema_with_version), then audited.
export async function updateFormSchema(
  id: string,
  schema: Omit<FormSchema, 'id' | 'slug' | 'created_at' | 'updated_at' | 'created_by'>,
  context: { editedBy: string; editReason?: string }
): Promise<FormSchema> {
  const current = await getFormSchema(id);
  if (!current) {
    throw new FormNotFoundError();
  }

  const { data, error } = await supabase.rpc('update_form_schema_with_version', {
    p_id: id,
    p_name: schema.name,
    p_description: schema.description ?? null,
    p_version: schema.version,
    p_schema: { steps: schema.steps },
    p_edited_by: context.editedBy,
    p_edit_reason: context.editReason ?? 'Updated',
    p_document_number: schema.documentNumber ?? null,
    p_document_revision: schema.documentRevision ?? null,
  });

  if (error) {
    if (error.code === 'P0002') {
      throw new FormNotFoundError();
    }
    throw new Error(error.message);
  }

  const updated = toFormSchema(data);

  await createAuditLogEntry({
    user_id: context.editedBy,
    action: 'UPDATE',
    resource_type: 'form',
    resource_id: id,
    old_data: current,
    new_data: updated,
  });

  return updated;
}

// Soft delete: the row, its revisions and the slug are kept, so the audit
// trail stays complete and old /forms/<slug> links never point elsewhere.
export async function deleteFormSchema(
  id: string,
  context: { editedBy: string }
): Promise<void> {
  const current = await getFormSchema(id);
  if (!current) {
    throw new FormNotFoundError();
  }

  const { error } = await supabase
    .from('form_schemas')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .is('deleted_at', null);

  if (error) {
    throw new Error(error.message);
  }

  await createAuditLogEntry({
    user_id: context.editedBy,
    action: 'DELETE',
    resource_type: 'form',
    resource_id: id,
    old_data: current,
    new_data: null,
  });
}

// Form drafts
export async function getDraft(formId: string, userId: string): Promise<FormDraft | null> {
  const { data, error } = await supabase
    .from('form_drafts')
    .select('*')
    .eq('form_id', formId)
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  return data;
}

export async function saveDraft(draft: {
  form_id: string;
  user_id: string;
  current_step: number;
  completed_steps: number[];
  data: Record<string, Record<string, any>>;
}): Promise<FormDraft> {
  const { data, error } = await supabase
    .from('form_drafts')
    .upsert({
      form_id: draft.form_id,
      user_id: draft.user_id,
      current_step: draft.current_step,
      completed_steps: draft.completed_steps,
      data: draft.data,
    }, {
      onConflict: 'form_id,user_id',
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function deleteDraft(formId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('form_drafts')
    .delete()
    .eq('form_id', formId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

// Form submissions
export async function submitForm(submission: {
  form_id: string;
  user_id: string;
  data: Record<string, Record<string, any>>;
  module_revisions?: ModulePins;
  flow_version?: number;
  // Rule warnings computed on the server (flow submissions only).
  rule_warnings?: unknown[];
}): Promise<string> {
  // Inserting the submission and clearing the draft in one DB transaction
  // (see 20260921190000_atomic_submit_and_clear_draft.sql) avoids a
  // duplicate-submission risk: with two separate calls, a failure in the
  // draft delete after a successful insert would throw here, and a client
  // retry could create a second submission even though the first had
  // already gone through.
  // Flow submissions also pin the module revisions and flow version they
  // were filled against; plain forms send the three original params only.
  const pins = submission.module_revisions
    ? {
        p_module_revisions: submission.module_revisions,
        p_flow_version: submission.flow_version,
        p_rule_warnings: submission.rule_warnings ?? [],
      }
    : {};
  const { data, error } = await supabase.rpc('submit_form_and_clear_draft', {
    p_form_schema_id: submission.form_id,
    p_user_id: submission.user_id,
    p_form_data: submission.data,
    ...pins,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
