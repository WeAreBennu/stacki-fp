// GET /api/v1/submissions: one page of submissions in the public shape.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { ListQuery } from './listQuery';
import { lookupNames } from './lookupNames';
import type { ApiSubmissionList } from './schemas';
import { listSubmissionRows } from './submissionRows';
import { toApiSubmissionSummary } from './toApiSubmission';

export async function listApiSubmissions(db: SupabaseClient, query: ListQuery): Promise<ApiSubmissionList> {
  const { rows, total } = await listSubmissionRows(db, query);
  const names = await lookupNames(db, {
    userIds: rows.map((row) => row.user_id),
    companyIds: rows.map((row) => row.company_id),
  });
  return {
    data: rows.map((row) => toApiSubmissionSummary(row, names)),
    page: query.page,
    limit: query.limit,
    total,
    total_pages: Math.ceil(total / query.limit),
  };
}
