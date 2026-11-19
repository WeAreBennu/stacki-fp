// Reads and saves a build sheet's internal (QP only) answers (#121) in
// build_sheet_internal_data. Saves check the version (concurrent edits) and
// are recorded in audit_log with the old and new values and the reason.
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import type { InternalData } from '@/lib/flows/internalData';
import type { InternalRecord } from './internalDetail';

export type { InternalRecord };

export interface InternalSaveContext {
  editedBy: string;
  editReason: string;
  expectedVersion: number;
}

export class InternalDataConflictError extends Error {
  constructor(public readonly current: InternalRecord) {
    super('Internal fields were changed by someone else');
  }
}

const TABLE = 'build_sheet_internal_data';
const NONE: InternalRecord = { data: {}, version: 0 };

export async function getInternalData(db: SupabaseClient, buildSheetId: string): Promise<InternalRecord> {
  const { data, error } = await db.from(TABLE).select('data, version').eq('build_sheet_id', buildSheetId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { data: data.data as InternalData, version: data.version as number } : NONE;
}

// The first save inserts version 1; later ones update the expected version.
// A row that moved on in between (or a racing first insert) is a conflict.
async function write(db: SupabaseClient, id: string, data: InternalData, context: InternalSaveContext) {
  const row = { data, version: context.expectedVersion + 1, updated_by: context.editedBy };
  const query =
    context.expectedVersion === 0
      ? db.from(TABLE).insert({ build_sheet_id: id, ...row })
      : db.from(TABLE).update(row).eq('build_sheet_id', id).eq('version', context.expectedVersion);
  return query.select('data, version').single();
}

const RACE_CODES = new Set(['PGRST116', '23505']);

export async function saveInternalData(
  db: SupabaseClient,
  buildSheetId: string,
  data: InternalData,
  context: InternalSaveContext,
): Promise<InternalRecord> {
  const current = await getInternalData(db, buildSheetId);
  if (current.version !== context.expectedVersion) throw new InternalDataConflictError(current);

  const { data: saved, error } = await write(db, buildSheetId, data, context);
  if (error) {
    if (RACE_CODES.has(error.code)) throw new InternalDataConflictError(await getInternalData(db, buildSheetId));
    throw new Error(error.message);
  }

  await createAuditLogEntry({
    user_id: context.editedBy,
    action: 'UPDATE',
    resource_type: 'submission',
    resource_id: buildSheetId,
    old_data: { internal_data: current.data, internal_version: current.version },
    new_data: { internal_data: saved.data, internal_version: saved.version, edit_reason: context.editReason },
  });
  return { data: saved.data as InternalData, version: saved.version as number };
}
