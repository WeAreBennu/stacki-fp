// Flow drafts: one saved build sheet per user and flow. A draft keeps the
// module revisions and flow version it was started with.
import { createServerClient } from '@/lib/db/supabase';
import { draftPins } from '@/lib/flows/draftPins';
import type { FlowAnswers, FlowPosition, ModulePins } from '@/lib/flows/types';

const supabase = createServerClient();

export interface FlowDraft {
  form_id: string;
  user_id: string;
  data: unknown;
  module_revisions: ModulePins | null;
  flow_version: number | null;
  flow_position: FlowPosition | null;
  last_saved_at: string;
}

export async function getFlowDraft(formId: string, userId: string): Promise<FlowDraft | null> {
  const { data, error } = await supabase
    .from('form_drafts')
    .select('*')
    .eq('form_id', formId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data as FlowDraft | null;
}

export interface FlowDraftInput {
  formId: string;
  userId: string;
  data: FlowAnswers;
  position: FlowPosition;
  pins: ModulePins;
  flowVersion: number;
}

async function upsertFlowDraft(input: FlowDraftInput): Promise<FlowDraft> {
  const { data, error } = await supabase
    .from('form_drafts')
    .upsert(
      {
        form_id: input.formId,
        user_id: input.userId,
        data: input.data,
        flow_position: input.position,
        module_revisions: input.pins,
        flow_version: input.flowVersion,
        current_step: 0,
        completed_steps: [],
      },
      { onConflict: 'form_id,user_id' },
    )
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as FlowDraft;
}

// An existing draft on the current flow version keeps its original pins; new
// drafts and drafts from an older flow version take the given ones.
export async function saveFlowDraft(input: FlowDraftInput): Promise<FlowDraft> {
  const existing = await getFlowDraft(input.formId, input.userId);
  return upsertFlowDraft({ ...input, pins: draftPins(existing, input.flowVersion) ?? input.pins });
}

// Writes a whole new draft over any existing one, with exactly the given pins
// (a duplicated sheet is trimmed against them, so they must not be swapped).
export async function replaceFlowDraft(input: FlowDraftInput): Promise<FlowDraft> {
  return upsertFlowDraft(input);
}
