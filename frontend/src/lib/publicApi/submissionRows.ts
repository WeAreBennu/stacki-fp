// Reads build_sheets rows for the public API on the service-role client the
// caller passes in. Lists are ordered by updated_at, oldest first, then by
// reference, so a system syncing with updated_since can page forward.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Submission } from '@/lib/submissions/types';
import type { ListQuery } from './listQuery';

export type SubmissionRow = Submission & { company_id?: string | null };

export const SUMMARY_COLUMNS =
  'reference, status, document_number, document_revision, version, created_at, updated_at, user_id, company_id';

export type SummaryRow = Pick<
  SubmissionRow,
  'reference' | 'status' | 'document_number' | 'document_revision' | 'version' | 'created_at' | 'updated_at' | 'user_id' | 'company_id'
>;

export async function listSubmissionRows(
  db: SupabaseClient,
  { status, updated_since, page, limit }: ListQuery,
): Promise<{ rows: SummaryRow[]; total: number }> {
  let query = db.from('build_sheets').select(SUMMARY_COLUMNS, { count: 'exact' });
  if (status) query = query.in('status', status);
  if (updated_since) query = query.gte('updated_at', updated_since);

  const offset = (page - 1) * limit;
  const { data, error, count } = await query
    .order('updated_at', { ascending: true })
    .order('reference', { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to list submissions: ${error.message}`);
  return { rows: (data ?? []) as SummaryRow[], total: count ?? 0 };
}

export async function findSubmissionRow(db: SupabaseClient, reference: string): Promise<SubmissionRow | null> {
  const { data, error } = await db.from('build_sheets').select('*').eq('reference', reference).maybeSingle();
  if (error) throw new Error(`Failed to get submission: ${error.message}`);
  if (!data) return null;
  const { search_text: _search, ...row } = data as SubmissionRow & { search_text?: string };
  return row;
}
