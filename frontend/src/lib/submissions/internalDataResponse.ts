// PUT /api/submissions/[id]/internal (#121): admin and developer users save
// the internal (QP only) answers of a build sheet, with a reason. The values
// are checked against the internal fields of the module revisions the order
// was pinned to; a stale version is a 409 with the current values.
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { internalSectionsOf, validateInternalData } from '@/lib/flows/internalData';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';
import { InternalDataConflictError, saveInternalData } from './internalDataService';

const stepData = z.record(z.string(), z.record(z.string(), z.unknown()));

export const internalSaveSchema = z.object({
  data: z.record(z.string(), stepData),
  expected_version: z.number().int().min(0),
  edit_reason: z.string().trim().min(1, 'A reason is required').max(500),
});

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export interface InternalSaveRequest {
  db: SupabaseClient;
  submission: { id: string; form_data: unknown };
  modules: ModuleSchemas;
  body: unknown;
  userId: string;
}

export async function saveInternalResponse({ db, submission, modules, body, userId }: InternalSaveRequest): Promise<Response> {
  const parsed = internalSaveSchema.safeParse(body);
  if (!parsed.success) return json({ error: 'Validation failed', details: parsed.error.issues }, 400);

  const { data, expected_version, edit_reason } = parsed.data;
  const sections = internalSectionsOf(BUILD_SHEET_FLOW, modules, submission.form_data as FlowAnswers);
  const errors = validateInternalData(sections, data);
  if (Object.keys(errors).length > 0) return json({ error: 'Validation failed', details: errors }, 400);

  try {
    const saved = await saveInternalData(db, submission.id, data, {
      editedBy: userId,
      editReason: edit_reason,
      expectedVersion: expected_version,
    });
    return json({ internal: saved }, 200);
  } catch (error) {
    if (error instanceof InternalDataConflictError) return json({ error: error.message, current: error.current }, 409);
    throw error;
  }
}
