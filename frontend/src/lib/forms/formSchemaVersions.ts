// Read access to the form schema revision history (form_schema_versions).
// Writes happen in the database (see update_form_schema_with_version).

import { createServerClient } from '@/lib/db/supabase';
import type { FormStep } from './types';

const supabase = createServerClient();

export interface FormSchemaVersion {
  id: string;
  form_schema_id: string;
  revision: number;
  name: string;
  description: string | null;
  version: number;
  schema: { steps: FormStep[] };
  steps: FormStep[];
  document_number: string | null;
  document_revision: string | null;
  edited_by: string;
  edit_reason: string;
  created_at: string;
}

function toVersion(row: any): FormSchemaVersion {
  return { ...row, steps: row.schema.steps };
}

// Newest revision first.
export async function listFormSchemaVersions(formId: string): Promise<FormSchemaVersion[]> {
  const { data, error } = await supabase
    .from('form_schema_versions')
    .select('*')
    .eq('form_schema_id', formId)
    .order('revision', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map(toVersion);
}

export async function getFormSchemaVersion(
  formId: string,
  revision: number
): Promise<FormSchemaVersion | null> {
  const { data, error } = await supabase
    .from('form_schema_versions')
    .select('*')
    .eq('form_schema_id', formId)
    .eq('revision', revision)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  return toVersion(data);
}
