// Form service
// Handles form schemas and drafts

import { createServerClient } from '@/lib/db/supabase';
import type { FormSchema, FormDraft } from './types';

const supabase = createServerClient();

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

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    version: data.version,
    steps: data.schema.steps,
    created_at: data.created_at,
    updated_at: data.updated_at,
    created_by: data.created_by,
  };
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

  return (data || []).map(item => ({
    id: item.id,
    name: item.name,
    description: item.description,
    version: item.version,
    steps: item.schema.steps,
    created_at: item.created_at,
    updated_at: item.updated_at,
    created_by: item.created_by,
  }));
}

export async function createFormSchema(
  schema: Omit<FormSchema, 'id' | 'created_at' | 'updated_at'>
): Promise<FormSchema> {
  const { data, error } = await supabase
    .from('form_schemas')
    .insert({
      name: schema.name,
      description: schema.description,
      version: schema.version,
      schema: { steps: schema.steps },
      created_by: schema.created_by,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    version: data.version,
    steps: data.schema.steps,
    created_at: data.created_at,
    updated_at: data.updated_at,
    created_by: data.created_by,
  };
}

export async function updateFormSchema(
  id: string,
  schema: Omit<FormSchema, 'id' | 'created_at' | 'updated_at' | 'created_by'>
): Promise<FormSchema> {
  const { data, error } = await supabase
    .from('form_schemas')
    .update({
      name: schema.name,
      description: schema.description,
      version: schema.version,
      schema: { steps: schema.steps },
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    version: data.version,
    steps: data.schema.steps,
    created_at: data.created_at,
    updated_at: data.updated_at,
    created_by: data.created_by,
  };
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
}): Promise<string> {
  // Inserting the submission and clearing the draft in one DB transaction
  // (see 20260921190000_atomic_submit_and_clear_draft.sql) avoids a
  // duplicate-submission risk: with two separate calls, a failure in the
  // draft delete after a successful insert would throw here, and a client
  // retry could create a second submission even though the first had
  // already gone through.
  const { data, error } = await supabase.rpc('submit_form_and_clear_draft', {
    p_form_schema_id: submission.form_id,
    p_user_id: submission.user_id,
    p_form_data: submission.data,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
